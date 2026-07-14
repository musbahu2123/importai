import { Marketplace } from "@/types/marketplace";
import { Connector } from "./types";
import connector1688 from "./1688/connector";
import connectorPinduoduo from "./pinduoduo/connector";

const REGISTRY: Partial<Record<Marketplace, Connector>> = {
  [Marketplace.ONE_SIX_EIGHT_EIGHT]: connector1688,
  [Marketplace.PINDUODUO]: connectorPinduoduo,
};

export function getConnector(marketplace: Marketplace): Connector {
  const connector = REGISTRY[marketplace];
  if (!connector) {
    throw new Error(
      `No connector registered for marketplace: ${marketplace}. ` +
        `Available: ${getAvailableMarketplaces().join(", ")}`,
    );
  }
  return connector;
}

export function getConnectors(marketplaces: Marketplace[]): Connector[] {
  return marketplaces.map(getConnector);
}

export function isConnectorAvailable(marketplace: Marketplace): boolean {
  return marketplace in REGISTRY && REGISTRY[marketplace] !== undefined;
}

export function getAvailableMarketplaces(): Marketplace[] {
  return Object.keys(REGISTRY) as Marketplace[];
}

export function getAvailableSupplierConnectors(): Marketplace[] {
  return getAvailableMarketplaces().filter((m) =>
    SUPPLIER_SOURCES.includes(m as any),
  );
}
