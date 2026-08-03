export type ServiceDate = `${number}-${number}-${number}`;

export interface RouteSummary {
  id: string;
  slug: string;
  shortName: string;
  longName: string;
  color?: string;
}
