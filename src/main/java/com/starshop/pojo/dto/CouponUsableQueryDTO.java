package com.starshop.pojo.dto;

import lombok.Data;

import java.util.List;

/**
 * 结算页查询可用优惠券的入参
 */
@Data
public class CouponUsableQueryDTO {

    /**
     * 本单商品明细，只有 productId / price / quantity 参与优惠计算
     */
    private List<OrderItemDTO> items;
}
