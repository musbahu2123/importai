export enum Marketplace {
  // Chinese suppliers
  ALIBABA = "alibaba",
  ALIEXPRESS = "aliexpress",
  TAOBAO = "taobao",
  PINDUODUO = "pinduoduo",
  JD = "jd",
  TMALL = "tmall",
  YIWUGO = "yiwugo",
  MADE_IN_CHINA = "made_in_china",
  GLOBAL_SOURCES = "global_sources",
  DHGATE = "dhgate",
  XIANYU = "xianyu",
  ONE_SIX_EIGHT_EIGHT = "1688",

  // Nigerian marketplaces
  JUMIA = "jumia",
  KONGA = "konga",

  // Global marketplaces
  AMAZON = "amazon",
  EBAY = "ebay",
  TEMU = "temu",

  // Demand sources
  FACEBOOK_ADS = "facebook_ads",
  TIKTOK = "tiktok",
  INSTAGRAM = "instagram",
  YOUTUBE = "youtube",
  GOOGLE_TRENDS = "google_trends",
}

export const SUPPLIER_SOURCES = [
  Marketplace.ALIBABA,
  Marketplace.ALIEXPRESS,
  Marketplace.TAOBAO,
  Marketplace.PINDUODUO,
  Marketplace.JD,
  Marketplace.TMALL,
  Marketplace.YIWUGO,
  Marketplace.MADE_IN_CHINA,
  Marketplace.GLOBAL_SOURCES,
  Marketplace.DHGATE,
  Marketplace.XIANYU,
  Marketplace.ONE_SIX_EIGHT_EIGHT,
] as const;

export const SALES_CHANNELS = [
  Marketplace.JUMIA,
  Marketplace.KONGA,
  Marketplace.AMAZON,
  Marketplace.EBAY,
  Marketplace.TEMU,
] as const;

export const DEMAND_SOURCES = [
  Marketplace.FACEBOOK_ADS,
  Marketplace.TIKTOK,
  Marketplace.INSTAGRAM,
  Marketplace.YOUTUBE,
  Marketplace.GOOGLE_TRENDS,
] as const;

export type SupplierSource = (typeof SUPPLIER_SOURCES)[number];
export type SalesChannel = (typeof SALES_CHANNELS)[number];
export type DemandSource = (typeof DEMAND_SOURCES)[number];
