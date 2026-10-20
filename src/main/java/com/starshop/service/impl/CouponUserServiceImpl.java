package com.starshop.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.starshop.mapper.CouponUserMapper;
import com.starshop.pojo.entity.CouponUser;
import com.starshop.pojo.enums.CouponUseStatusEnum;
import com.starshop.service.CouponUserService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Slf4j
@Service
public class CouponUserServiceImpl extends ServiceImpl<CouponUserMapper, CouponUser> implements CouponUserService {

    /**
     * 将用户优惠券标记为已使用
     * @param couponUserId 用户持有的优惠券记录ID
     * @return 是否更新成功
     */
    @Override
    public boolean markCouponAsUsed(Long couponUserId) {
        boolean updated = lambdaUpdate()
                .eq(CouponUser::getId, couponUserId)
                .set(CouponUser::getUseStatus, CouponUseStatusEnum.USED.getCode())
                .set(CouponUser::getUpdateTime, LocalDateTime.now())
                .update();
        log.info("优惠券使用标记更新，couponUserId={}，结果={}", couponUserId, updated);
        return updated;
    }
}