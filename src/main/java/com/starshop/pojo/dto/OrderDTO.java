package com.starshop.pojo.dto;

import lombok.Data;

import java.util.List;

@Data
public class OrderDTO {
    private String addressId;
    private String remark;
    private String freight;
    private String totalAmount;
    private String couponUserId;
    private List<OrderItemDTO> orderItems;
}
