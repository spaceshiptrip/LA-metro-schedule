export type ServiceDate = `${number}-${number}-${number}`;

export interface RouteSummary {
  id: string;
  slug: string;
  shortName: string;
  longName: string;
  routeType?: number;
  color?: string;
}

export interface DataSource {
  id: string;
  label: string;
  url: string;
  retrievedAt: string;
  sha256?: string;
}

export interface ServiceDateRange {
  start: ServiceDate;
  end: ServiceDate;
}

export interface RouteManifestEntry extends RouteSummary {
  dataPath: string;
}

export interface Manifest {
  schemaVersion: number;
  datasetId: string;
  generatedAt: string;
  source: DataSource;
  serviceDateRange: ServiceDateRange;
  routeCatalogPath: string;
  stationCatalogPath: string;
  routes: RouteManifestEntry[];
}

export interface Station {
  id: string;
  key: string;
  name: string;
  aliases: string[];
  lat?: number;
  lon?: number;
  routes: string[];
}

export interface StationCatalog {
  schemaVersion: number;
  stations: Station[];
}

export interface RouteCatalog {
  schemaVersion: number;
  routes: RouteSummary[];
}

export type DirectionId = 0 | 1;
export type ServiceCategory = "weekday" | "saturday" | "sunday-holiday";

export interface ServiceWindow {
  category: ServiceCategory;
  dates: ServiceDate[];
}

export interface StopTime {
  stationKey: string;
  arrival: number;
  departure: number;
  stopSequence: number;
  pickupType?: 0 | 1 | 2 | 3;
  dropOffType?: 0 | 1 | 2 | 3;
}

export interface Trip {
  tripId: string;
  serviceCategory: ServiceCategory;
  serviceDates: ServiceDate[];
  directionId: DirectionId;
  directionLabel: string;
  headsign: string;
  stopTimes: StopTime[];
}

export interface CompiledRouteData extends RouteSummary {
  schemaVersion: number;
  serviceDateRange: ServiceDateRange;
  serviceWindows: ServiceWindow[];
  trips: Trip[];
}
