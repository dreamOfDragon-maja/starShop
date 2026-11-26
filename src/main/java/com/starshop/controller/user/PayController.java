package com.starshop.controller.user;

import com.starshop.common.result.Result;
import com.starshop.constant.MessageConstant;
import com.starshop.pojo.entity.Order;
import com.starshop.pojo.enums.OrderStatusEnum;
import com.starshop.service.OrderService;
import jakarta.annotation.Resource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

/**
 * 支付相关接口（当前为模拟支付模式，方便开发调试）
 */
@Slf4j
@RestController
@RequestMapping("/api/pay")
public class PayController {

    @Resource
    private OrderService orderService;

    /**
     * 发起支付
     */
    @PostMapping("/wechat/start")
    public Result startPay(@RequestParam String orderNo) {
        log.info("【模拟支付】发起支付 orderNo={}", orderNo);
        // 先校验订单状态是否可支付
        Order order = orderService.lambdaQuery().eq(Order::getOrderNo, orderNo).one();
        if (order == null) {
            return Result.error(MessageConstant.ORDER_NOT_FOUND);
        }
        if (order.getStatus() != OrderStatusEnum.PENDING_PAYMENT) {
            return Result.error(MessageConstant.ERR_ORDER_CANNOT_PAY_MSG);
        }
        // 返回假的 prepay_id，前端可以据此调用 confirm 接口
        return Result.success("mock_prepay_id_" + orderNo);
    }

    /**
     * 确认支付（模拟微信回调）
     */
    @PostMapping("/wechat/confirm")
    public Result confirmPay(@RequestParam String orderNo) {
        log.info("【模拟支付】确认支付 orderNo={}", orderNo);
        return orderService.paySuccessOrder(orderNo);
    }

    /**
     * 模拟支付失败
     */
    @PostMapping("/mock/cancel")
    public Result mockCancel(@RequestParam String orderNo,
                             @RequestParam(required = false, defaultValue = "用户主动取消") String reason) {
        log.info("【模拟支付】取消订单 orderNo={}, reason={}", orderNo, reason);
        return orderService.cancelOrder(orderNo, reason);
    }
}