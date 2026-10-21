package com.starshop.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.starshop.common.creation.SnowflakeIdGenerator;
import com.starshop.common.mapstruct.CopyMapper;
import com.starshop.constant.DataConstant;
import com.starshop.constant.MessageConstant;
import com.starshop.constant.RedisKeyConstant;
import com.starshop.context.BaseContext;
import com.starshop.infrastructure.redis.connect.RedisConnector;
import com.starshop.mapper.CouponMapper;
import com.starshop.pojo.dto.CouponCreateDTO;
import com.starshop.pojo.dto.CouponUsableQueryDTO;
import com.starshop.pojo.dto.OrderItemDTO;
import com.starshop.pojo.entity.Coupon;
import com.starshop.pojo.entity.CouponScopeDetail;
import com.starshop.pojo.entity.CouponUser;
import com.starshop.pojo.entity.OrderItem;
import com.starshop.pojo.enums.CouponUseStatusEnum;
import com.starshop.pojo.enums.CouponValidModeEnum;
import com.starshop.pojo.vo.CouponVO;
import com.starshop.pojo.vo.UserCouponVO;
import com.starshop.common.result.Result;
import com.starshop.service.CouponService;
import com.starshop.service.CouponUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.RedisOperations;
import org.springframework.data.redis.core.SessionCallback;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CouponServiceImpl extends ServiceImpl<CouponMapper, Coupon> implements CouponService {

    private final CopyMapper copyMapper;

    private final SnowflakeIdGenerator snowflakeIdGenerator;

    private final CouponMapper couponMapper;

    private final CouponUserService couponUserService;

    /**
     * 优惠券类型常量
     */
    private static final int COUPON_TYPE_FULL_REDUCTION = 1; // 满减
    private static final int COUPON_TYPE_DISCOUNT = 2;        // 折扣
    private static final int COUPON_TYPE_NO_THRESHOLD = 3;    // 无门槛
    private static final int COUPON_TYPE_SINGLE_PRODUCT = 4;  // 单品券

    /**
     * 领券后 N 天的券没配天数时的兜底有效期
     */
    private static final int DEFAULT_RECEIVE_VALID_DAYS = 7;

    /**
     * 管理端添加优惠券
     * @param couponCreateDTO
     * @return
     */
    @Override
    public Result<?> saveCouponAdmin(CouponCreateDTO couponCreateDTO) {
        Coupon coupon = copyMapper.couponCreateDTOToCoupon(couponCreateDTO);
        //雪花算法生成优惠券编码
        coupon.setCouponNo(snowflakeIdGenerator.generateCouponNo());
        boolean isSuccess = save(coupon);
        if (!isSuccess) {
            return Result.error(MessageConstant.DATA_ERROR);
        }
        return Result.success();
    }

    /**
     * 领券中心的优惠券列表
     */
    @Override
    public Result<List<CouponVO>> getClaimableCouponList() {
        Long userId = Long.valueOf(BaseContext.getUserId());

        //查询优惠券
        List<Coupon> couponList = lambdaQuery()
                .eq(Coupon::getStatus, DataConstant.ONE_INT)
                .eq(Coupon::getIsElimination, DataConstant.ZERO_INT)
                .orderByAsc(Coupon::getId)
                .list();
        if (couponList.isEmpty()) {
            return Result.success(new ArrayList<>(0));
        }

        //一次查出这个用户领过的券，避免逐张券去 count
        List<Long> couponIdList = couponList.stream().map(Coupon::getId).toList();
        Map<Long, Long> receivedCountMap = couponUserService.lambdaQuery()
                .eq(CouponUser::getUserId, userId)
                .in(CouponUser::getCouponId, couponIdList)
                //已退回的不占用限领名额
                .ne(CouponUser::getUseStatus, CouponUseStatusEnum.RETURNED.getCode())
                .list()
                .stream()
                .collect(Collectors.groupingBy(CouponUser::getCouponId, Collectors.counting()));

        List<CouponVO> couponVOList = couponList.stream().map(coupon -> {
            //获取领取次数
            int receivedCount = receivedCountMap.getOrDefault(coupon.getId(), 0L).intValue();
            //判断是否领取完
            boolean soldOut = isSoldOut(coupon);
            //是否已经达到单人领券上限（为null或0时表示无限制）
            boolean limitReached = coupon.getLimitPerPerson() != null
                    && coupon.getLimitPerPerson() > 0
                    && receivedCount >= coupon.getLimitPerPerson();
            //映射
            CouponVO couponVO = copyMapper.couponToCouponVO(coupon);

            couponVO.setSoldOut(soldOut);
            couponVO.setCanReceive(!soldOut && !limitReached);
            couponVO.setUserReceivedCount(receivedCount);

            return couponVO;
        }).toList();

        return Result.success(couponVOList);
    }

    /**
     * 用户领取优惠券
     */
    @Override
    public Result<?> receiveCoupon(Long couponId) {
        if (Objects.isNull(couponId)) {
            return Result.error(MessageConstant.DATA_ERROR);
        }
        Long userId = Long.valueOf(BaseContext.getUserId());
        Coupon coupon = getById(couponId);
        if (Objects.isNull(coupon)) {
            return Result.error(MessageConstant.COUPON_NOT_EXISTS);
        }
        if (!coupon.getStatus().equals(DataConstant.ONE_INT)) {
            return Result.error(MessageConstant.COUPON_NOT_RELEASING);
        }
        if (isSoldOut(coupon)) {
            return Result.error(MessageConstant.COUPON_SOLD_OUT);
        }
        //查询用户领取该优惠券次数
        Long receivedCount = couponUserService.lambdaQuery()
                .eq(CouponUser::getUserId, userId)
                .eq(CouponUser::getCouponId, couponId)
                .ne(CouponUser::getUseStatus, CouponUseStatusEnum.RETURNED.getCode())
                .count();
        if (coupon.getLimitPerPerson() != null && coupon.getLimitPerPerson() > 0
                && receivedCount >= coupon.getLimitPerPerson()) {
            return Result.error(MessageConstant.COUPON_RECEIVE_LIMIT);
        }

        //个人有效期：固定时间券跟着券走，领券后N天的从领取时刻起算
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime validStart;
        LocalDateTime validEnd;
        if (CouponValidModeEnum.FIXED_TIME.getCode().equals(coupon.getValidMode())) {
            validStart = coupon.getValidStart();
            validEnd = coupon.getValidEnd();
            if (Objects.nonNull(validEnd) && now.isAfter(validEnd)) {
                return Result.error(MessageConstant.COUPON_EXPIRED);
            }
        } else {
            validStart = now;
            Integer receiveValidDays = coupon.getReceiveValidDays();
            int validDays = (Objects.isNull(receiveValidDays) || receiveValidDays <= 0)
                    ? DEFAULT_RECEIVE_VALID_DAYS : receiveValidDays;
            validEnd = now.plusDays(validDays);
        }

        CouponUser couponUser = CouponUser.builder()
                .userId(userId)
                .couponId(couponId)
                .validStart(validStart)
                .validEnd(validEnd)
                //还没到生效时间算未开始，否则直接算未用
                .useStatus(validStart.isAfter(now)
                        ? CouponUseStatusEnum.UN_BEGIN.getCode()
                        : CouponUseStatusEnum.UNUSED.getCode())
                .build();

        if (!couponUserService.save(couponUser)) {
            return Result.error(MessageConstant.SQL_MESSAGE_SAVE_ERROR);
        }

        //已领取数用 SQL 自增，避免并发下拿旧值覆盖
        lambdaUpdate()
                .eq(Coupon::getId, couponId)
                .setSql("receive_quota = receive_quota + 1")
                .update();

        //复用缓存重建，把新领的券同步进 coupon:{id}:detail 和状态集合
        updateCouponRedisCache();

        return Result.success();
    }

    /**
     * 库存是否已领完（总发行量为 0 或 null 表示不限量）
     */
    private static boolean isSoldOut(Coupon coupon) {
        Integer totalQuota = coupon.getTotalQuota();
        if (Objects.isNull(totalQuota) || totalQuota <= 0) {
            return false;
        }
        Integer receiveQuota = Objects.isNull(coupon.getReceiveQuota()) ? 0 : coupon.getReceiveQuota();
        return receiveQuota >= totalQuota;
    }


    /**
     * 初始化更新优惠券缓存
     */
    @Override
    public void updateCouponRedisCache() {
        //多表查询
        List<Coupon> couponList = couponMapper.selectCouponWithMutexCroupAndScopeDetail();

        //批量写入缓存
        RedisConnector.executePipelined(new SessionCallback<>() {
            @Override
            public <K, V> Object execute(@Nullable RedisOperations<K, V> operations) throws DataAccessException {
                for (Coupon coupon : couponList) {
                    Long couponId = coupon.getId();
                    String key = RedisKeyConstant.PREFIX_COUPON + couponId + ":" + RedisKeyConstant.DETAIL;;
                    RedisConnector.setHashObject(key, coupon);
                }
                return null;
            }
        });
        List<Long> couponIdList = couponList.stream().map(Coupon::getId).toList();

        if (couponIdList.isEmpty()) {
            return;
        }
        //查询所有拥有优惠券的用户，并且根据优惠券id分组
        Map<Long, List<CouponUser>> couponUserMap = couponUserService.lambdaQuery().in(CouponUser::getCouponId, couponIdList).list()
                .stream().collect(Collectors.groupingBy(CouponUser::getCouponId));
        //为优惠券设置用户个人优惠券的具体信息
        couponList.forEach(coupon -> coupon.setCouponUserList(couponUserMap.get(coupon.getId())));
        //筛选固定时间类型的优惠券
        List<Coupon> couponFixedTimeList = couponList.stream()
                .filter(coupon -> Objects.equals(coupon.getValidMode(), CouponValidModeEnum.FIXED_TIME.getCode()))
                .toList();
        updateCouponFixedTimeListCache(couponFixedTimeList);
        //筛选非固定时间的优惠券
        List<Coupon> couponAfterReceiveList = couponList.stream().filter(coupon -> Objects.equals(coupon.getValidMode(), CouponValidModeEnum.AFTER_RECEIVE.getCode()))
                .toList();
        updateAfterReceiveListCache(couponAfterReceiveList);
    }


    /**
     * 更新固定时间优惠券缓存
     * 维护 ZSet 存储优惠券id 监控状态变化 , 维护 Set 存储用户 id
     * @param couponList 固定时间优惠券列表
     */
    private void updateCouponFixedTimeListCache(List<Coupon> couponList) {
        if (couponList == null || couponList.isEmpty()) {
            return;
        }
        for (Coupon coupon : couponList) {
            //优惠券起始时间
            LocalDateTime validStart = coupon.getValidStart();
            LocalDateTime validEnd = coupon.getValidEnd();
            LocalDateTime now = LocalDateTime.now();
            Long couponId = coupon.getId();
            //拥有这张券的用户集合
            List<CouponUser> couponUserList = coupon.getCouponUserList();

            //未使用
            if (now.isBefore(validStart)) {
                //服务器默认时区毫秒时间戳
                long timestamp = validStart.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
                String key = RedisKeyConstant.PREFIX_COUPON + RedisKeyConstant.COUPON_FIXED_TIME_UN_BEGIN;
                //缓存未开始的优惠券id，监控
                RedisConnector.opsForZSet().add(key, couponId, timestamp);
                String userIdListSetKey = couponUseStatusIdSet(couponId, CouponUseStatusEnum.UN_BEGIN);
                //缓存拥有这张券的用户id集合，distinct（）：去重
                RedisConnector.safeAddToSet(userIdListSetKey, couponUserList.stream()
                        .map(CouponUser::getUserId).distinct().toArray(Object[]::new));
                //已过期
            } else if (now.isAfter(validEnd)) {
                HashSet<Long> used = new HashSet<>();
                HashSet<Long> expired = new HashSet<>();
                for (CouponUser couponUser : couponUserList) {
                    //未开始，过期，退回统一判定为过期
                    switch (CouponUseStatusEnum.getByCode(couponUser.getUseStatus())) {
                        case UN_BEGIN, EXPIRED, RETURNED -> expired.add(couponUser.getUserId());
                        case USED -> used.add(couponUser.getUserId());
                    }
                }
                String expireKey = couponUseStatusIdSet(couponId, CouponUseStatusEnum.EXPIRED);
                String usedKey = couponUseStatusIdSet(couponId, CouponUseStatusEnum.USED);

                RedisConnector.safeAddToSet(expireKey, expired.toArray(new Object[0]));
                RedisConnector.safeAddToSet(usedKey, used.toArray(new Object[0]));
            //有效期内
            } else {
                long timestamp = validEnd.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
                String key = RedisKeyConstant.PREFIX_COUPON + RedisKeyConstant.COUPON_FIXED_TIME_IN_PROGRESS;
                //缓存在有效期内的优惠券，监控
                RedisConnector.opsForZSet().add(key, couponId, timestamp);
                //分为未使用，已使用，退回三个set
                Set<Long> unused = new HashSet<>();
                Set<Long> used = new HashSet<>();
                Set<Long> returned = new HashSet<>();
                for (CouponUser couponUser : couponUserList) {
                    switch (CouponUseStatusEnum.getByCode(couponUser.getUseStatus())) {
                        case UN_BEGIN, UNUSED -> unused.add(couponUser.getUserId());
                        case USED -> used.add(couponUser.getUserId());
                        case RETURNED -> returned.add(couponUser.getUserId());
                    }
                }
                String unusedKey = couponUseStatusIdSet(couponId, CouponUseStatusEnum.UNUSED);
                String usedKey = couponUseStatusIdSet(couponId, CouponUseStatusEnum.USED);
                String returnedKey = couponUseStatusIdSet(couponId, CouponUseStatusEnum.RETURNED);

                RedisConnector.safeAddToSet(unusedKey, unused.toArray(new Object[0]));
                RedisConnector.safeAddToSet(returnedKey, returned.toArray(new Object[0]));
                RedisConnector.safeAddToSet(usedKey, used.toArray(new Object[0]));
            }
        }
    }


    /**
     * 更新领劵后 N 天 优惠券缓存
     * 维护 ZSet (其中存储 couponUserId)监控状态变化 和 Set 存储用户 id
     * @param couponList 领券后 N 天优惠券列表
     */
    private void updateAfterReceiveListCache(List<Coupon> couponList) {
        //过滤掉已使用和已退回的优惠券
        filterCouponUserStatus(couponList, CouponUseStatusEnum.USED);
        filterCouponUserStatus(couponList, CouponUseStatusEnum.RETURNED);
        //再次过滤
        List<Coupon> userStatusFilterList = couponList.stream().peek(coupon -> {
            List<CouponUser> couponUserList = coupon.getCouponUserList().stream()
                    .filter(couponUser -> couponUser.getUseStatus().equals(CouponUseStatusEnum.UN_BEGIN.getCode())
                            || couponUser.getUseStatus().equals(CouponUseStatusEnum.UNUSED.getCode())
                            || couponUser.getUseStatus().equals(CouponUseStatusEnum.EXPIRED.getCode())).toList();
            coupon.setCouponUserList(couponUserList);
        }).toList();

        //批量处理
        RedisConnector.executePipelined(new SessionCallback<>() {
            @Override
            public <K, V> Object execute(@Nullable RedisOperations<K, V> operations) throws DataAccessException {
                for (Coupon coupon : userStatusFilterList) {
                    HashSet<Long> unused = new HashSet<>();
                    HashSet<Long> unBegin = new HashSet<>();
                    HashSet<Long> expired = new HashSet<>();
                    for (CouponUser couponUser : coupon.getCouponUserList()) {
                        switch (CouponUseStatusEnum.getByCode(coupon.getStatus())) {
                            case UN_BEGIN -> {
                                unBegin.add(couponUser.getUserId());
                                updateCouponUserRedisCache(couponUser);
                            }
                            case UNUSED -> {
                                unused.add(couponUser.getUserId());
                                updateCouponUserRedisCache(couponUser);
                            }
                            default -> expired.add(couponUser.getUserId());
                        }
                    }
                    Long couponId = coupon.getId();
                    RedisConnector.safeAddToSet(couponUseStatusIdSet(couponId, CouponUseStatusEnum.UNUSED), unused.toArray(new Object[0]));
                    RedisConnector.safeAddToSet(couponUseStatusIdSet(couponId, CouponUseStatusEnum.UN_BEGIN), unBegin.toArray(new Object[0]));
                    RedisConnector.safeAddToSet(couponUseStatusIdSet(couponId, CouponUseStatusEnum.EXPIRED), expired.toArray(new Object[0]));
                }
                return null;
            }
        });
    }


    /**
     * 过滤用户优惠券
     * @param couponList
     * @param couponUseStatusEnum
     */
    private static void filterCouponUserStatus(List<Coupon> couponList, CouponUseStatusEnum couponUseStatusEnum){
        //过滤
        List<Coupon> usedList = couponList.stream().peek(coupon -> {
            List<CouponUser> couponUserList = coupon.getCouponUserList()
                    .stream().filter(couponUser -> couponUser.getUseStatus().equals(couponUseStatusEnum.getCode())).toList();
            coupon.setCouponUserList(couponUserList);
        }).toList();

        //批量写入缓存
        RedisConnector.executePipelined(new SessionCallback<>() {
            @Override
            public <K, V> Object execute(@Nullable RedisOperations<K, V> operations) throws DataAccessException {
                for (Coupon coupon : usedList) {
                    Long couponId = coupon.getId();
                    String key = couponUseStatusIdSet(couponId, couponUseStatusEnum);

                    RedisConnector.safeAddToSet(key, coupon.getCouponUserList().stream()
                            .map(CouponUser::getUserId).distinct().toArray(Object[]::new));
                }
                return null;
            }
        });
    }

    /**
     * 更新 N 天后过期的优惠券的 ZSet 缓存 其中存储couponUserId
     * @param couponUser 用户持有的优惠券
     */
    private void updateCouponUserRedisCache(CouponUser couponUser) {
        Long couponUserId = couponUser.getCouponId();
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime start = couponUser.getValidStart();
        LocalDateTime end = couponUser.getValidEnd();
        //未开始
        if (now.isBefore(start)) {
            String key = RedisKeyConstant.PREFIX_COUPON  + ":" + RedisKeyConstant.AFTER_RECEIVE_TIME_UN_BEGIN;
            long timestamp = start.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
            RedisConnector.opsForZSet().add(key, couponUserId, timestamp);
        }
        //有效期内
        if (now.isAfter(start) && now.isBefore(end)) {
            String key = RedisKeyConstant.PREFIX_COUPON + RedisKeyConstant.AFTER_RECEIVE_TIME_IN_PROGRESS;
            long timestamp = end.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
            RedisConnector.opsForZSet().add(key, couponUserId, timestamp);
        }
    }

    /**
     * couponUseStatus
     * coupon: + couponId + : + couponUseStatus: + key + idList
     * @param couponId
     * @param couponUseStatusEnum
     * @return
     */
    public static String couponUseStatusIdSet(Long couponId, CouponUseStatusEnum couponUseStatusEnum) {
        return RedisKeyConstant.PREFIX_COUPON + couponId + ":" + RedisKeyConstant.USE_STATUS + couponUseStatusEnum.getKey() + RedisKeyConstant.ID_LIST;
    }


    /**
     * 结算页查询当前用户持有的优惠券
     * 与 calculateDiscount 用同一套校验规则，只是不可用时把原因返回给前端而不是抛异常
     * @param queryDTO 本单商品明细
     * @return 优惠券列表（可用的排前面，优惠金额大的更靠前）
     */
    @Override
    public Result<List<UserCouponVO>> getUsableCouponList(CouponUsableQueryDTO queryDTO) {
        List<OrderItemDTO> itemDTOs = queryDTO == null ? null : queryDTO.getItems();
        if (itemDTOs == null || itemDTOs.isEmpty()) {
            return Result.success(new ArrayList<>());
        }

        Long userId = Long.valueOf(BaseContext.getUserId());
        List<OrderItem> orderItems = itemDTOs.stream()
                .map(copyMapper::orderItemDTOToOrderItem)
                .collect(Collectors.toList());

        // 只列还没用掉、还没被退回的券；未生效/已过期的由下面的评估给出原因并置灰
        List<CouponUser> couponUsers = couponUserService.lambdaQuery()
                .eq(CouponUser::getUserId, userId)
                .in(CouponUser::getUseStatus,
                        CouponUseStatusEnum.UN_BEGIN.getCode(),
                        CouponUseStatusEnum.UNUSED.getCode())
                .list();
        if (couponUsers.isEmpty()) {
            return Result.success(new ArrayList<>());
        }

        // 一次性把券模板查出来，避免逐张查库
        Map<Long, Coupon> couponMap = couponMapper.selectCouponWithMutexCroupAndScopeDetail()
                .stream()
                //冲突合并函数：当出现相同 key（相同 id）时，保留第一个 a，丢弃后面重复的 b
                .collect(Collectors.toMap(Coupon::getId, coupon -> coupon, (a, b) -> a));

        List<UserCouponVO> result = couponUsers.stream()
                .map(couponUser -> {
                    Coupon coupon = couponMap.get(couponUser.getCouponId());
                    CouponEvaluation evaluation = evaluateCoupon(couponUser, coupon, orderItems);
                    UserCouponVO vo = copyMapper.couponUserToUserCouponVO(couponUser);
                    if (coupon != null) {
                        copyMapper.updateUserCouponVOFromCoupon(coupon, vo);
                    }
                    vo.setUsable(evaluation.usable());
                    vo.setDiscountAmount(evaluation.discountAmount());
                    vo.setReason(evaluation.reason());
                    return vo;
                })
                .sorted(Comparator
                        // 可用的排前面
                        .comparing(UserCouponVO::getUsable, Comparator.<Boolean>reverseOrder())
                        // 可用的按优惠金额从大到小
                        .thenComparing(UserCouponVO::getDiscountAmount,
                                Comparator.nullsLast(Comparator.<BigDecimal>reverseOrder()))
                        // 其余按到期时间从近到远
                        .thenComparing(UserCouponVO::getValidEnd,
                                Comparator.nullsLast(Comparator.<LocalDateTime>naturalOrder())))
                .collect(Collectors.toList());

        return Result.success(result);
    }

    /**
     * 计算优惠券优惠金额
     * @param couponUserId 用户持有的优惠券记录ID（CouponUser.id）
     * @param orderItems 订单商品明细列表
     * @return 优惠金额
     */
    @Override
    public BigDecimal calculateDiscount(Long couponUserId, List<OrderItem> orderItems) {
        if (Objects.isNull(couponUserId) || orderItems == null || orderItems.isEmpty()) {
            return BigDecimal.ZERO;
        }

        // 1. 查询用户持有的优惠券记录
        CouponUser couponUser = couponUserService.getById(couponUserId);
        // 2. 查询优惠券模板（含适用范围明细）
        Coupon coupon = Objects.isNull(couponUser) ? null : findCouponTemplate(couponUser.getCouponId());
        CouponEvaluation evaluation = evaluateCoupon(couponUser, coupon, orderItems);
        if (!evaluation.usable()) {
            throw new IllegalArgumentException(evaluation.reason());
        }
        return evaluation.discountAmount();
    }

    /**
     * 判断一张券在当前订单下是否可用，可用则算出优惠金额
     * 校验顺序与原来的 calculateDiscount 保持一致
     */
    private CouponEvaluation evaluateCoupon(CouponUser couponUser, Coupon coupon, List<OrderItem> orderItems) {
        if (Objects.isNull(couponUser)) {
            return new CouponEvaluation(false, null, MessageConstant.COUPON_NOT_OWNED);
        }

        // 1. 校验优惠券状态
        Integer useStatus = couponUser.getUseStatus();
        if (CouponUseStatusEnum.USED.getCode().equals(useStatus)) {
            return new CouponEvaluation(false, null, MessageConstant.COUPON_ALREADY_USED);
        }
        if (CouponUseStatusEnum.EXPIRED.getCode().equals(useStatus)
                || CouponUseStatusEnum.RETURNED.getCode().equals(useStatus)) {
            return new CouponEvaluation(false, null, MessageConstant.COUPON_EXPIRED);
        }

        // 2. 校验有效期
        LocalDateTime now = LocalDateTime.now();
        if (now.isBefore(couponUser.getValidStart())) {
            return new CouponEvaluation(false, null, MessageConstant.COUPON_NOT_YET_VALID);
        }
        if (now.isAfter(couponUser.getValidEnd())) {
            return new CouponEvaluation(false, null, MessageConstant.COUPON_EXPIRED);
        }

        // 3. 券模板
        if (Objects.isNull(coupon)) {
            return new CouponEvaluation(false, null, MessageConstant.COUPON_NOT_EXISTS);
        }

        // 4. 计算适用金额
        BigDecimal applicableAmount = calcApplicableAmount(coupon, orderItems);
        if (applicableAmount.compareTo(BigDecimal.ZERO) <= 0) {
            return new CouponEvaluation(false, null, MessageConstant.COUPON_PRODUCT_NOT_MATCH);
        }

        // 5. 满减/折扣券检查最低消费门槛（无门槛券和单品券不检查）
        Integer couponType = coupon.getCouponType();
        if ((COUPON_TYPE_FULL_REDUCTION == couponType || COUPON_TYPE_DISCOUNT == couponType)
                && coupon.getMinSpend() != null
                && applicableAmount.compareTo(coupon.getMinSpend()) < 0) {
            return new CouponEvaluation(false, null, MessageConstant.COUPON_MIN_SPEND_NOT_MET);
        }

        // 6. 计算优惠金额
        return new CouponEvaluation(true, calcDiscountAmount(coupon, applicableAmount), null);
    }

    /**
     * 按券模板 id 查询（含互斥组、适用范围明细）
     */
    private Coupon findCouponTemplate(Long couponId) {
        return couponMapper.selectCouponWithMutexCroupAndScopeDetail()
                .stream()
                .filter(c -> c.getId().equals(couponId))
                .findFirst()
                .orElse(null);
    }

    /**
     * 单张券的评估结果
     * @param usable 是否可用
     * @param discountAmount 可用时的优惠金额
     * @param reason 不可用原因
     */
    private record CouponEvaluation(boolean usable, BigDecimal discountAmount, String reason) {
    }

    /**
     * 计算适用金额（根据优惠券适用范围筛选订单商品）
     */
    private BigDecimal calcApplicableAmount(Coupon coupon, List<OrderItem> orderItems) {
        List<CouponScopeDetail> scopeDetails = coupon.getCouponScopeDetailList();
        // 全场通用券，所有商品金额求和
        if (scopeDetails == null || scopeDetails.isEmpty()) {
            //multiply():单价 × 数量 reduce():累加求和
            return orderItems.stream()
                    .map(item -> item.getPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
        }

        // 有范围限制的券，只计算匹配的商品
        Set<Long> targetIdSet = scopeDetails.stream()
                .map(CouponScopeDetail::getTargetId)
                .collect(Collectors.toSet());

        return orderItems.stream()
                .filter(item -> targetIdSet.contains(item.getProductId()))
                .map(item -> item.getPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * 按优惠券类型计算优惠金额
     */
    private BigDecimal calcDiscountAmount(Coupon coupon, BigDecimal applicableAmount) {
        Integer couponType = coupon.getCouponType();
        return switch (couponType) {
            case COUPON_TYPE_FULL_REDUCTION, COUPON_TYPE_NO_THRESHOLD, COUPON_TYPE_SINGLE_PRODUCT -> {
                // 满减 / 无门槛 / 单品券：直接减面值
                BigDecimal faceValue = coupon.getFaceValue();
                yield faceValue != null ? faceValue : BigDecimal.ZERO;
            }
            case COUPON_TYPE_DISCOUNT -> {
                BigDecimal discountRate = coupon.getDiscountRate();
                if (discountRate == null || discountRate.compareTo(BigDecimal.ZERO) <= 0) {
                    yield BigDecimal.ZERO;
                }
                // 折扣券：applicableAmount * (1 - discountRate/10)
                BigDecimal discount = applicableAmount.multiply(
                        BigDecimal.ONE.subtract(discountRate.divide(BigDecimal.TEN, 4, RoundingMode.HALF_UP)));
                //不超过 maxDiscount
                BigDecimal maxDiscount = coupon.getMaxDiscount();
                if (maxDiscount != null && maxDiscount.compareTo(BigDecimal.ZERO) > 0
                        && discount.compareTo(maxDiscount) > 0) {
                    yield maxDiscount;
                }
                yield discount.setScale(2, RoundingMode.HALF_UP);
            }
            default -> BigDecimal.ZERO;
        };
    }
}