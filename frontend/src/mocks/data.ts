import type {
  Banner,
  Category,
  Coupon,
  FactoryInfo,
  FirstComment,
  Notice,
  Product,
  SearchKeyword,
  SimpleProduct,
} from '@/api/types'

const description = (story: string, material: string, care: string) => `
  <p>${story}</p>
  <h4>材质与工艺</h4>
  <p>${material}</p>
  <h4>日常养护</h4>
  <p>${care}</p>
`

export const mockCategories: Category[] = [
  {
    id: 1,
    name: '陶器与玻璃',
    parentId: 0,
    sort: 1,
    status: 1,
    children: [
      { id: 11, name: '杯盏', parentId: 1, sort: 1, status: 1 },
      { id: 12, name: '花器', parentId: 1, sort: 2, status: 1 },
    ],
  },
  {
    id: 2,
    name: '香氛与蜡烛',
    parentId: 0,
    sort: 2,
    status: 1,
    children: [
      { id: 21, name: '香薰', parentId: 2, sort: 1, status: 1 },
      { id: 22, name: '香薰蜡烛', parentId: 2, sort: 2, status: 1 },
    ],
  },
  {
    id: 3,
    name: '织物与家居',
    parentId: 0,
    sort: 3,
    status: 1,
    children: [
      { id: 31, name: '寝居', parentId: 3, sort: 1, status: 1 },
      { id: 32, name: '餐桌', parentId: 3, sort: 2, status: 1 },
    ],
  },
  {
    id: 4,
    name: '文具与器物',
    parentId: 0,
    sort: 4,
    status: 1,
    children: [
      { id: 41, name: '书写', parentId: 4, sort: 1, status: 1 },
      { id: 42, name: '收纳', parentId: 4, sort: 2, status: 1 },
    ],
  },
]

export const mockProducts: Product[] = [
  {
    id: 101,
    categoryId: 11,
    name: '手作粗陶马克杯',
    sellPoint: '低温柴烧 · 每一只都有不同的落灰',
    price: 128,
    stock: 36,
    image: '/mock/p1.svg',
    imageUrls: ['/mock/p1.svg'],
    salesCount: 236,
    viewCount: 1820,
    isCollection: 0,
    description: description(
      '来自景德镇的小型工作室，以低温柴烧的方式保留陶土最初的颗粒感。杯身不施满釉，手指触到的地方，是泥土被火焰吻过的痕迹。',
      '高岭土、天然草木灰釉。口径 8.5cm，高 9cm，容量约 320ml。每只杯子的落灰与色泽略有差异。',
      '建议手洗，避免骤冷骤热。可用稀释的食用醋轻柔去除茶垢，自然晾干即可。',
    ),
    specList: [
      { id: 1011, productId: 101, specText: '原陶色 / 320ml', price: 128, stock: 22 },
      { id: 1012, productId: 101, specText: '灰釉色 / 320ml', price: 148, stock: 14 },
    ],
  },
  {
    id: 102,
    categoryId: 22,
    name: '雪松与烟草香薰蜡烛',
    sellPoint: '木质调 · 手工浇注大豆蜡',
    price: 269,
    stock: 18,
    image: '/mock/p2.svg',
    imageUrls: ['/mock/p2.svg'],
    salesCount: 189,
    viewCount: 1440,
    isCollection: 0,
    description: description(
      '前调是刚劈开的雪松木，中段浮出一点干燥的烟草叶，尾调落在安静的琥珀上。适合傍晚，适合把灯调暗之后。',
      '天然大豆蜡、无铅棉芯、植物精油。净含量 220g，燃烧时长约 50 小时。',
      '首次燃烧请保持 1.5 小时，让蜡面均匀融化。每次点燃前修剪烛芯至 5mm。',
    ),
    specList: [{ id: 1021, productId: 102, specText: '220g / 雪松烟草', price: 269, stock: 18 }],
  },
  {
    id: 103,
    categoryId: 12,
    name: '锤目纹玻璃花瓶',
    sellPoint: '手工吹制 · 光线落下的方式',
    price: 398,
    stock: 12,
    image: '/mock/p3.svg',
    imageUrls: ['/mock/p3.svg'],
    salesCount: 74,
    viewCount: 980,
    isCollection: 0,
    description: description(
      '手工吹制的玻璃表面留下细密的锤目纹，注入清水后，光会沿着纹理缓慢流动。不插花时，它也是一件安静的器物。',
      '高硼硅玻璃，手工吹制。高 24cm，口径 9cm。每只的纹理与气泡略有不同。',
      '可用温水与中性洗涤剂手洗。避免磕碰，不建议放入洗碗机。',
    ),
    specList: [{ id: 1031, productId: 103, specText: '透明 / 高24cm', price: 398, stock: 12 }],
  },
  {
    id: 104,
    categoryId: 32,
    name: '亚麻餐巾（两件组）',
    sellPoint: '水洗亚麻 · 越用越柔软',
    price: 168,
    stock: 40,
    image: '/mock/p4.svg',
    imageUrls: ['/mock/p4.svg'],
    salesCount: 312,
    viewCount: 2100,
    isCollection: 0,
    description: description(
      '未经漂白的亚麻，经过多次水洗后呈现出自然的褶皱与垂坠。两件一组，足够日常轮换，也适合在周末的餐桌上认真铺开。',
      '100% 亚麻，成品水洗。尺寸 45cm × 45cm，两件装。',
      '可机洗 30℃ 以下，低温烘干或自然晾干。无需熨烫，褶皱是它的一部分。',
    ),
    specList: [
      { id: 1041, productId: 104, specText: '燕麦色 / 45×45cm', price: 168, stock: 20 },
      { id: 1042, productId: 104, specText: '鼠尾草绿 / 45×45cm', price: 168, stock: 20 },
    ],
  },
  {
    id: 105,
    categoryId: 41,
    name: '黄铜书签',
    sellPoint: '手工拉丝 · 会随时间氧化出温润包浆',
    price: 89,
    stock: 55,
    image: '/mock/p5.svg',
    imageUrls: ['/mock/p5.svg'],
    salesCount: 420,
    viewCount: 1680,
    isCollection: 0,
    description: description(
      '一块薄薄的黄铜，边缘经过手工打磨，夹在书页之间不会留下压痕。用久了，它会从明亮变成温润的旧金色。',
      '黄铜，手工拉丝。尺寸 12cm × 2cm，附棉质收纳袋。',
      '避免接触水与酸性液体。氧化属自然现象，可用擦银布轻轻恢复光泽。',
    ),
    specList: [{ id: 1051, productId: 105, specText: '黄铜 / 12cm', price: 89, stock: 55 }],
  },
  {
    id: 106,
    categoryId: 12,
    name: '岩灰陶土花器',
    sellPoint: '粗粝表面 · 适合一两枝枯枝',
    price: 458,
    stock: 9,
    image: '/mock/p6.svg',
    imageUrls: ['/mock/p6.svg'],
    salesCount: 58,
    viewCount: 760,
    isCollection: 0,
    description: description(
      '不追求光滑，也不刻意做旧。陶土在手中缓慢成型，留下清晰的指痕。插一枝干花，或者什么都不放。',
      '岩灰陶土，高温烧制。高 30cm，腹径 18cm。底部有排水孔。',
      '可用干布擦拭。长期室外放置前，建议做一次防水处理。',
    ),
    specList: [{ id: 1061, productId: 106, specText: '岩灰 / 高30cm', price: 458, stock: 9 }],
  },
  {
    id: 107,
    categoryId: 31,
    name: '羊毛绒靠枕',
    sellPoint: '新西兰羊毛 · 像一小块安静的云',
    price: 329,
    stock: 24,
    image: '/mock/p7.svg',
    imageUrls: ['/mock/p7.svg'],
    salesCount: 142,
    viewCount: 1120,
    isCollection: 0,
    description: description(
      '羊毛的纤维会在使用中慢慢蓬松，靠上去的时候，能听见很轻的摩擦声。颜色取自雨后的苔藓。',
      '新西兰羊毛外层，羽丝绒内胆。尺寸 45cm × 45cm，含枕芯。',
      '外套可拆洗，建议干洗或冷水手洗。内胆定期晾晒，避免暴晒。',
    ),
    specList: [{ id: 1071, productId: 107, specText: '苔藓绿 / 45×45cm', price: 329, stock: 24 }],
  },
  {
    id: 108,
    categoryId: 32,
    name: '原木托盘',
    sellPoint: '一整块白蜡木 · 手工打磨圆角',
    price: 218,
    stock: 31,
    image: '/mock/p8.svg',
    imageUrls: ['/mock/p8.svg'],
    salesCount: 267,
    viewCount: 1560,
    isCollection: 0,
    description: description(
      '由一整块白蜡木挖制而成，保留了木纹的走向。早餐、茶、或者只是随手放下的钥匙，都有了归处。',
      '白蜡木，食品级木蜡油。长 32cm，宽 22cm，厚 2.5cm。',
      '不可浸泡。使用后以湿布擦拭并晾干，每 3—6 个月可薄涂一次木蜡油。',
    ),
    specList: [{ id: 1081, productId: 108, specText: '原木色 / 32×22cm', price: 218, stock: 31 }],
  },
]

export const mockBanners: Banner[] = [
  {
    id: 1,
    title: '为安静的日常，甄选好物',
    imageUrl: '/mock/hero.svg',
    linkUrl: '/shop',
    linkType: 'url',
    sort: 1,
  },
  {
    id: 2,
    title: '从工坊到日常',
    imageUrl: '/mock/story.svg',
    linkUrl: '/about',
    linkType: 'url',
    sort: 2,
  },
]

export const mockNotices: Notice[] = [
  {
    id: 1,
    title: '新季好物已上架',
    content: '本季我们从景德镇与杭州的工坊带回一批小批量好物。数量有限，售完即止。',
    createTime: '2026-11-20 10:00:00',
  },
  {
    id: 2,
    title: '关于包装',
    content: '所有订单均使用可回收纸材与玉米淀粉缓冲材料，尽量减少一次性塑料。',
    createTime: '2026-11-12 10:00:00',
  },
  {
    id: 3,
    title: '工坊开放日',
    content: '每月最后一个周六，我们会在工作室举办小型好物分享会，详情请留意公告。',
    createTime: '2026-11-01 10:00:00',
  },
]

export const mockAbout: FactoryInfo = {
  image: '/mock/story.svg',
  factoryName: 'STAR SHOP 好物选品店',
  introduction:
    '我们相信，日常使用的好物会悄悄影响一个人的生活节奏。STAR SHOP 从各地小型工坊与品牌挑选陶器、香氛、织物与木质物件，不追逐数量，只在意一件东西是否经得起长时间的相处。\n\n每一件上架的商品，我们都亲自使用过。它们不必完美，但应当诚实。',
  serviceHotline: null,
  officialWechat: null,
  address: '中国 · 杭州',
  copyrightInfo: '© 2026 STAR SHOP. ALL RIGHTS RESERVED.',
}

export const mockKeywords: SearchKeyword[] = [
  { id: 1, keyword: '陶器', isHot: 1, isShow: 1 },
  { id: 2, keyword: '香薰', isHot: 1, isShow: 1 },
  { id: 3, keyword: '亚麻', isHot: 1, isShow: 1 },
  { id: 4, keyword: '黄铜', isHot: 1, isShow: 1 },
  { id: 5, keyword: '花器', isHot: 1, isShow: 1 },
  { id: 6, keyword: '手工', isHot: 0, isShow: 1 },
]

export const mockCoupons: Coupon[] = [
  {
    id: 1,
    activityName: '新客初见礼',
    couponType: 1,
    faceValue: 30,
    minSpend: 199,
    validMode: 1,
    validStart: '2026-11-01T00:00:00',
    validEnd: '2027-03-31T23:59:59',
    totalQuota: 0,
    receiveQuota: 860,
    limitPerPerson: 1,
    canReceive: true,
    soldOut: false,
    userReceivedCount: 0,
  },
  {
    id: 2,
    activityName: '秋日好物季',
    couponType: 2,
    discountRate: 8.8,
    maxDiscount: 80,
    minSpend: 299,
    validMode: 2,
    receiveValidDays: 14,
    totalQuota: 500,
    receiveQuota: 372,
    limitPerPerson: 2,
    canReceive: true,
    soldOut: false,
    userReceivedCount: 0,
  },
  {
    id: 3,
    activityName: '无门槛心意券',
    couponType: 3,
    faceValue: 15,
    validMode: 2,
    receiveValidDays: 7,
    totalQuota: 1000,
    receiveQuota: 1000,
    limitPerPerson: 1,
    canReceive: false,
    soldOut: true,
    userReceivedCount: 0,
  },
]

export const mockComments: FirstComment[] = [
  {
    id: 9001,
    productId: '101',
    productSpecText: '原陶色 / 320ml',
    userId: '21',
    userNickname: '林',
    isBuyer: 1,
    isAppendComment: 0,
    isAnonymous: 0,
    isGoodReview: 1,
    rating: '5',
    content:
      '杯子比照片里更有分量，落灰的地方在光下很好看。每天早上的第一杯水都用它，握着很踏实。',
    imageUrls: '/mock/p1.svg',
    likeCount: '12',
    like: false,
    createTime: '2026-11-18T09:32:00',
    createTimeBusinessText: '6 天前',
  },
  {
    id: 9002,
    productId: '101',
    productSpecText: '灰釉色 / 320ml',
    userId: '7',
    userNickname: '青禾',
    isBuyer: 1,
    isAppendComment: 1,
    isAnonymous: 0,
    isGoodReview: 1,
    rating: '5',
    content: '包装很认真，杯子没有任何磕碰。灰釉比想象中更温柔，已经推荐给朋友。',
    imageUrls: null,
    likeCount: '8',
    like: false,
    createTime: '2026-11-09T21:10:00',
    createTimeBusinessText: '15 天前',
  },
  {
    id: 9003,
    productId: '101',
    productSpecText: '原陶色 / 320ml',
    userId: '33',
    userNickname: '匿名',
    isBuyer: 1,
    isAppendComment: 0,
    isAnonymous: 1,
    isGoodReview: 0,
    rating: '4',
    content: '杯型很好看，容量对喜欢大杯的人来说略小。整体质感是满意的。',
    imageUrls: null,
    likeCount: '3',
    like: false,
    createTime: '2026-10-28T15:45:00',
    createTimeBusinessText: '1 个月前',
  },
]

export function findMockProduct(productId: string | number): Product {
  const id = Number(productId)
  return mockProducts.find((item) => item.id === id) || { ...mockProducts[0], id: Number.isFinite(id) ? id : 101 }
}

export function mockCategoryProducts(categoryId?: number, isFirst = false): SimpleProduct[] {
  if (!categoryId) return mockProducts
  if (isFirst) {
    const childIds = mockCategories.find((item) => item.id === categoryId)?.children?.map((item) => item.id) || []
    return mockProducts.filter((item) => childIds.includes(item.categoryId))
  }
  return mockProducts.filter((item) => item.categoryId === categoryId)
}

export function mockSearchProducts(keyword: string): SimpleProduct[] {
  const query = keyword.trim().toLowerCase()
  if (!query) return mockProducts
  return mockProducts.filter(
    (item) =>
      item.name.toLowerCase().includes(query) ||
      item.sellPoint.toLowerCase().includes(query) ||
      String(item.categoryId).includes(query),
  )
}
