/** 后端统一响应结构 */
export interface ApiResult<T = unknown> {
  success: boolean
  code: number
  msg?: string | null
  data?: T
}

export interface PageResult<T> {
  list: T[]
  total: number
  pageNum: number
  pageSize: number
  totalPages: number
}

export interface CursorEntity {
  sortType: string
  sortValue?: string | null
  sortId?: number | null
  querySize?: number
}

export interface CursorResult<T> {
  cursorCommonEntity?: CursorEntity
  list: T[]
  isEnd: boolean
}

export interface SimpleCursorEntity {
  sortValue?: string | null
  sortId?: number | null
  querySize?: number
}

export interface SimpleCursorResult<T> {
  simpleCursorCommonEntity?: SimpleCursorEntity
  list: T[]
  isEnd: boolean
}

/* ---------- 用户 ---------- */

export interface UserInfo {
  id: string
  nickname?: string | null
  avatar?: string | null
  phone?: string | null
  openid?: string | null
}

export interface UserDetail {
  id: string
  nickname?: string | null
  avatar?: string | null
  phone?: string | null
}

export interface LoginPayload {
  username: string
  password: string
}

export interface RegisterPayload {
  username: string
  password: string
  phone: string
}

export interface LoginResult {
  accessToken: string
  refreshToken: string
  userInfo: UserInfo
}

export interface RefreshResult {
  accessToken: string
  refreshToken: string
}

/* ---------- 商品 ---------- */

export interface SimpleProduct {
  id: number
  categoryId: number
  name: string
  image: string
  sellPoint: string
  price: number
  status?: number | string
  viewCount?: number
  salesCount?: number
  createTime?: string
  updateTime?: string
}

export interface ProductSpec {
  id: number
  productId: number
  specText: string
  price: number
  enterprisePrice?: number | null
  stock: number
}

export interface Product extends SimpleProduct {
  description?: string | null
  stock: number
  enterprisePrice?: number | null
  isCollection?: number
  imageUrls?: string[] | null
  specList?: ProductSpec[] | null
}

export interface Category {
  id: number
  name: string
  parentId: number
  iconUrl?: string
  sort?: number
  status?: number
  children?: Category[]
}

export interface Banner {
  id: number
  title?: string | null
  imageUrl: string
  linkUrl?: string | null
  linkType?: string | null
  sort?: number
  status?: unknown
}

export interface Notice {
  id: number
  title: string
  content: string
  status?: unknown
  createTime?: string
  updateTime?: string
}

export interface FactoryInfo {
  image?: string | null
  factoryName?: string | null
  introduction?: string | null
  serviceHotline?: string | null
  officialWechat?: string | null
  address?: string | null
  copyrightInfo?: string | null
}

export interface SearchKeyword {
  id: number
  keyword: string
  isHot?: unknown
  isShow?: unknown
}

export interface CategoryProductQuery {
  sortType: string
  sortValue?: string
  sortId?: number
  querySize?: number
  categoryId: number
  isFirstCategoryId: boolean
}

export interface SearchProductQuery {
  sortType: string
  sortValue?: string
  sortId?: number
  querySize?: number
  keyword: string
}

/* ---------- 购物车 ---------- */

export interface CartItem {
  id?: string
  userId?: string
  productId: string
  specId: string
  quantity: number
  price: number
  stock: number
  productName: string
  productImage: string
  specText: string
  createTime?: string
  updateTime?: string
}

export interface CartUpdateItem {
  productId: string
  specId: string
  quantity: number
}

/* ---------- 地址 ---------- */

export interface Address {
  id: number
  userId?: number
  receiver: string
  phone: string
  province: string
  city: string
  district: string
  detailAddress: string
  isDefault: boolean
  createTime?: string
  updateTime?: string
}

export interface AddressPayload {
  id?: string
  receiver: string
  phone: string
  province: string
  city: string
  district: string
  detailAddress: string
  isDefault: boolean
}

/* ---------- 优惠券 ---------- */

export interface Coupon {
  id: number
  activityName: string
  couponType: number
  faceValue?: number | null
  discountRate?: number | null
  maxDiscount?: number | null
  minSpend?: number | null
  validMode: number
  validStart?: string | null
  validEnd?: string | null
  receiveValidDays?: number | null
  totalQuota?: number | null
  receiveQuota?: number | null
  limitPerPerson?: number | null
  canReceive?: boolean
  soldOut?: boolean
  userReceivedCount?: number
}

export interface UserCoupon {
  couponUserId: number
  couponId: number
  activityName: string
  couponType: number
  faceValue?: number | null
  discountRate?: number | null
  maxDiscount?: number | null
  minSpend?: number | null
  validStart?: string | null
  validEnd?: string | null
  useStatus: number
  usable: boolean
  discountAmount?: number | null
  reason?: string | null
}

/* ---------- 订单 ---------- */

export interface OrderItem {
  productId: string
  specId: string
  quantity: number
  price: string
  productName: string
  productImage: string
  specText: string
}

export interface OrderAddress {
  receiver: string
  phone: string
  province: string
  city: string
  district: string
  detailAddress: string
}

export interface OrderWithItem {
  orderNo: string
  userId?: string
  addressId?: string
  totalGoodsAmount?: string
  totalAmount: string
  freight: string
  couponUserId?: string | null
  couponDiscountAmount?: string
  remark?: string | null
  status: string
  payType?: string | null
  payTime?: string | null
  createTime: string
  updateTime?: string
  orderItems: OrderItem[]
  address?: OrderAddress | null
}

export interface OrderTracking {
  logisticsStatus: string
  location: string
  description: string
  createTime: string
}

export interface OrderLogistics {
  orderId: string
  logisticsCompany?: string | null
  logisticsNo?: string | null
  orderTrackings: OrderTracking[]
}

export interface CreateOrderPayload {
  addressId: string
  remark?: string
  freight: string
  totalAmount: string
  couponUserId?: string | null
  orderItems: OrderItem[]
}

/* ---------- 评论 ---------- */

export interface FirstComment {
  id: number
  productId: string
  productSpecId?: string
  productSpecText?: string
  userId?: string
  userNickname?: string
  userAvatar?: string
  isBuyer?: number
  isAppendComment?: number
  isAnonymous?: number
  isGoodReview?: number
  rating?: string
  content?: string
  imageUrls?: string | null
  likeCount?: string | number
  like?: boolean
  createTime?: string
  createTimeBusinessText?: string
}

export interface SecondComment {
  id: number
  productId: string
  userId?: string
  userNickname?: string
  userAvatar?: string
  isBuyer?: number
  isAnonymous?: number
  content?: string
  imageUrls?: string | null
  likeCount?: string | number
  like?: boolean
  replyUserId?: string
  replyUserNickname?: string
  createTime?: string
  createTimeBusinessText?: string
}

export interface AppendComment {
  id: string
  userId?: string
  content?: string
  imageUrls?: string | null
  createTime?: string
  createTimeBusinessText?: string
}

/* ---------- 其他 ---------- */

export interface FreightResult {
  freight: number
  productIds: string[]
}

export interface FeedbackPayload {
  content: string
  images?: string
  contact?: string
}
