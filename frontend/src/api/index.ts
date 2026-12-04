import { del, get, post, put } from './http'
import type {
  Address,
  AddressPayload,
  AppendComment,
  Banner,
  CartItem,
  CartUpdateItem,
  Category,
  CategoryProductQuery,
  Coupon,
  CreateOrderPayload,
  CursorResult,
  FactoryInfo,
  FeedbackPayload,
  FirstComment,
  FreightResult,
  LoginPayload,
  LoginResult,
  Notice,
  OrderLogistics,
  OrderWithItem,
  PageResult,
  Product,
  ProductSpec,
  RefreshResult,
  RegisterPayload,
  SearchKeyword,
  SearchProductQuery,
  SecondComment,
  SimpleCursorResult,
  SimpleProduct,
  UserCoupon,
  UserDetail,
  UserInfo,
} from './types'

export const api = {
  auth: {
    login: (payload: LoginPayload) => post<LoginResult>('/user/login/account', payload),
    register: (payload: RegisterPayload) => post<void>('/user/register', payload),
    refresh: (refreshToken: string) =>
      post<RefreshResult>('/user/refresh/token', undefined, { refreshToken }),
    me: () => get<UserInfo>('/user/info'),
    logout: () => post<void>('/user/logout'),
    changePassword: (username: string, passwordOld: string, passwordNew: string) =>
      put<void>('/user/change/password', undefined, { username, passwordOld, passwordNew }),
    forgetPassword: (username: string, phone: string, passwordNew: string) =>
      put<void>('/user/forget/password', undefined, { username, phone, passwordNew }),
  },

  user: {
    detail: () => get<UserDetail>('/user/detail/get'),
    update: (payload: { nickname?: string; avatar?: string; phone: string }) =>
      put<void>('/user/detail/update', payload),
    collections: (params: { sortValue?: string; sortId?: number; querySize?: number }) =>
      get<SimpleCursorResult<SimpleProduct>>('/user/collect/list', params),
    addCollection: (productId: string) =>
      post<void>('/user/collect/add', undefined, { productId }),
    removeCollection: (productIds: string) =>
      del<number>('/user/collect/delete', { productIds }),
  },

  address: {
    list: () => get<Address[]>('/address/list'),
    add: (payload: AddressPayload) => post<Address>('/address/add', payload),
    update: (payload: AddressPayload) => put<Address>('/address/update', payload),
    remove: (id: string | number) => del<void>('/address/delete', { id }),
  },

  cart: {
    list: () => get<CartItem[]>('/cart/list'),
    add: (payload: { productId: string; specId: string; quantity: number }) =>
      post<void>('/cart/add', payload),
    update: (cartItems: CartUpdateItem[]) => put<void>('/cart/update', { cartItems }),
    remove: (productIds: string, specIds: string) =>
      del<unknown>('/cart/products', { productIds, specIds }),
    clear: () => del<unknown>('/cart/clear'),
  },

  product: {
    hot: (limit = 8) => get<SimpleProduct[]>('/product/hot', { limit }),
    brief: (productIds: string) => get<SimpleProduct[]>('/product/brief/list', { productIds }),
    detail: (productId: string) => get<Product>('/product/detail', { productId }),
    categoryList: (params: CategoryProductQuery) =>
      get<CursorResult<SimpleProduct>>('/product/category/list', { ...params }),
    search: (params: SearchProductQuery) =>
      get<CursorResult<SimpleProduct>>('/product/search', { ...params }),
    related: (productName: string, limit = 8) =>
      get<SimpleProduct[]>('/product/related', { productName, limit }),
    specPrice: (productId: string, specId: string) =>
      get<{ price: number; productId: number; stock: number }>('/product/spec/price', {
        productId,
        specId,
      }),
    scroll: (beginId?: number, querySize = 40) =>
      get<SimpleCursorResult<SimpleProduct>>('/product/scroll/query/list', {
        beginId,
        querySize,
      }),
    keywords: () => get<SearchKeyword[] | string[]>('/product/user/keyword/list'),
  },

  category: {
    tree: () => get<Category[]>('/category/tree'),
  },

  banner: {
    list: () => get<Banner[]>('/banner/list'),
  },

  notice: {
    latest: (limit = 5) => get<Notice[]>('/notice/latest', { limit }),
  },

  about: {
    info: () => get<FactoryInfo>('/about/us/introduce'),
  },

  coupon: {
    list: () => get<Coupon[]>('/coupon/list'),
    receive: (couponId: number) => post<unknown>('/coupon/receive', undefined, { couponId }),
    usable: (items: { productId: string; price: string; quantity: number }[]) =>
      post<UserCoupon[]>('/coupon/usable/list', { items }),
  },

  order: {
    create: (payload: CreateOrderPayload) => post<OrderWithItem>('/order/create', payload),
    pageList: (pageName: string) =>
      get<OrderWithItem[]>('/order/page/list', { pageName }),
    list: (pageNum = 1, pageSize = 10, status = 'pendingPayment') =>
      get<PageResult<OrderWithItem>>('/order/list', { pageNum, pageSize, status }),
    detail: (orderNo: string) => get<OrderWithItem>('/order/detail', { orderNo }),
    cancel: (orderNo: string, cancelReason?: string) =>
      put<Record<string, string>>('/order/cancel', undefined, { orderNo, cancelReason }),
    confirmReceipt: (orderNo: string) =>
      put<Record<string, string>>('/order/confirmReceipt', undefined, { orderNo }),
    remove: (orderNo: string) => del<string>('/order/delete', { orderNo }),
    freight: (productIds: string, addressId: string) =>
      get<FreightResult>('/order/freight', { productIds, addressId }),
    logistics: (orderNo: string) => get<OrderLogistics>('/order/logistics', { orderNo }),
    search: (searchCondition: string) =>
      get<OrderWithItem[]>('/order/search', { searchCondition }),
    scroll: (beginId: number) =>
      get<{ list: OrderWithItem[]; endId: number }>('/order/scroll/query/list', { beginId }),
  },

  pay: {
    start: (orderNo: string) => post<string>('/pay/wechat/start', undefined, { orderNo }),
    confirm: (orderNo: string) =>
      post<{ orderNo: string; status: string }>('/pay/wechat/confirm', undefined, { orderNo }),
    cancel: (orderNo: string, reason?: string) =>
      post<unknown>('/pay/mock/cancel', undefined, { orderNo, reason }),
  },

  comment: {
    first: (productId: string, sortType = 'default', querySize = 10, sortValue?: string, sortId?: number) =>
      post<CursorResult<FirstComment>>(
        '/user/product/comment/firstComment/show',
        { sortType, querySize, sortValue, sortId },
        { productId },
      ),
    second: (firstCommentId: string, querySize = 20, sortValue?: string, sortId?: number) =>
      post<CursorResult<SecondComment>>(
        '/user/product/comment/secondComment/show',
        { sortType: 'default', querySize, sortValue, sortId },
        { firstCommentId },
      ),
    append: (firstCommentId: string) =>
      get<AppendComment>('/user/product/comment/appendComment/show', { firstCommentId }),
    count: (productId: string) =>
      get<string | number>('/user/product/comment/count/show', { productId }),
    like: (productCommentId: string, isLike: number, isFirstComment: number) =>
      put<void>('/user/product/comment/like', undefined, {
        productCommentId,
        isLike,
        isFirstComment,
      }),
  },

  upload: {
    image: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return post<string>('/upload/image', form)
    },
  },

  feedback: {
    add: (payload: FeedbackPayload) => post<void>('/feedback/add', payload),
  },
}

export type { ProductSpec }
