package com.starshop.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.starshop.pojo.entity.CouponUser;

public interface CouponUserService extends IService<CouponUser> {

    /**
     * 将用户优惠券标记为已使用
     * @param couponUserId 用户持有的优惠券记录ID
     * @return 是否更新成功
     */
    boolean markCouponAsUsed(Long couponUserId);
}