package com.starshop.pojo.vo;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.starshop.constant.DatePatternConstants;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 用户在结算页看到的「我的优惠券」
 * 与领券中心的 CouponVO 不同，这里的 id 是 coupon_user.id（下单时要传给 couponUserId）
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class UserCouponVO {

    /**
     * 用户持有的优惠券记录 id（coupon_user.id），下单时作为 couponUserId 传入
     */
    private Long couponUserId;

    /**
     * 优惠券模板 id
     */
    private Long couponId;

    /**
     * 活动名称
     */
    private String activityName;

    /**
     * 1满减 2折扣 3无门槛 4单品券
     */
    private Integer couponType;

    /**
     * 满减/无门槛金额
     */
    private BigDecimal faceValue;

    /**
     * 折扣率 0.88 = 88折
     */
    private BigDecimal discountRate;

    /**
     * 折扣上限
     */
    private BigDecimal maxDiscount;

    /**
     * 使用门槛
     */
    private BigDecimal minSpend;

    /**
     * 这张券的有效期（coupon_user 上的时间）
     */
    @JsonFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    private LocalDateTime validStart;

    @JsonFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    private LocalDateTime validEnd;

    /**
     * 0未开始 1未用 2已用 3已过期 4已退回
     */
    private Integer useStatus;

    /**
     * 当前订单是否可用
     */
    private Boolean usable;

    /**
     * 可用时本单能减多少钱
     */
    private BigDecimal discountAmount;

    /**
     * 不可用的原因，可用时为 null
     */
    private String reason;
}
