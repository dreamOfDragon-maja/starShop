package com.starshop.pojo.entity;

import com.baomidou.mybatisplus.annotation.*;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.starshop.constant.DatePatternConstants;
import com.starshop.pojo.enums.CommonStatus;
import com.starshop.pojo.enums.OrderStatusEnum;
import com.starshop.pojo.enums.PayTypeEnum;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.Accessors;
import lombok.experimental.FieldNameConstants;
import org.springframework.format.annotation.DateTimeFormat;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 订单表实体（MyBatis-Plus）
 */
@Data
@TableName("`order`")
@Accessors(chain = true)
@FieldNameConstants
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Order implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;
    /**
     * 订单ID（主键，自增）
     */
    @TableId(type = IdType.AUTO)
    private Long id;

    /**
     * 订单编号（唯一，格式：年月日+随机数）
     */
    @TableField
    private String orderNo;

    /**
     * 关联用户ID（外键）
     */
    private Long userId;

    /**
     * 关联地址ID（外键）
     */
    private Long addressId;

    /**
     * 商品总价
     */
    private BigDecimal totalGoodsAmount;

    /**
     * 运费（默认0.00）
     */
    private BigDecimal freight = BigDecimal.ZERO;

    /**
     * 实付款金额（商品总价+运费）
     */
    private BigDecimal totalAmount;

    /**
     * 订单状态（默认待支付）
     */
    private OrderStatusEnum status = OrderStatusEnum.PENDING_PAYMENT;

    /**
     * 支付方式（未支付/微信支付/支付宝）
     */
    private PayTypeEnum payType;

    /**
     * 支付时间（可为空）
     */
    @DateTimeFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    @JsonFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    private LocalDateTime payTime;

    /**
     * 发货时间（可为空）
     */
    @DateTimeFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    @JsonFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    private LocalDateTime deliverTime;

    /**
     * 确认收货时间（可为空）
     */
    @DateTimeFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    @JsonFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    private LocalDateTime receiveTime;

    /**
     * 取消时间（可为空）
     */
    @DateTimeFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    @JsonFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    private LocalDateTime cancelTime;

    /**
     * 订单取消原因（仅已取消状态有效，可为空）
     */
    private String cancelReason;

    /**
     * 使用的优惠券用户记录ID（CouponUser.id，可为空）
     */
    private Long couponUserId;
    /**
     * 优惠券优惠金额（可为空，不使用时为0）
     */
    private BigDecimal couponDiscountAmount = BigDecimal.ZERO;

    /**
     * 订单备注（用户填写，可为空）
     */
    private String remark;

    /**
     * 是否评价
     */
    private CommonStatus is_evaluate;

    /**
     * 是否删除
     */
    private CommonStatus is_deleted;

    /**
     * 地址相关(收件人,地址...)
     */
    @TableField(exist = false)
    private Address address;

    /**
     * 快递公司（可为空）
     */
    private String logisticsCompany;

    /**
     * 物流单号（可为空）
     */
    private String logisticsNo;

    /**
     * 创建时间（默认当前时间）
     */
    @TableField(fill = FieldFill.INSERT)
    @DateTimeFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    @JsonFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    private LocalDateTime createTime;

    /**
     * 更新时间（默认当前时间，更新时自动刷新）
     */
    @TableField(fill = FieldFill.INSERT_UPDATE)
    @DateTimeFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    @JsonFormat(pattern = DatePatternConstants.DATE_TIME_FORM)
    private LocalDateTime updateTime;


    @TableField(exist = false)
    private List<OrderItem> orderItems;

    @TableField(exist = false)
    private List<OrderTracking> orderTrackings;

    public BigDecimal getTotalGoodsAmount() {
        // @Builder 不会执行字段初始值（没有 @Builder.Default），未用券时 couponDiscountAmount 可能为 null，
        // 而 MyBatis-Plus 拼 INSERT 时会调用本方法，故此处兜底
        BigDecimal total = this.totalAmount == null ? BigDecimal.ZERO : this.totalAmount;
        BigDecimal discount = this.couponDiscountAmount == null ? BigDecimal.ZERO : this.couponDiscountAmount;
        BigDecimal freightAmount = this.freight == null ? BigDecimal.ZERO : this.freight;
        return total.add(discount).subtract(freightAmount);
    }
}