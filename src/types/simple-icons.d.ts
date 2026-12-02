// The installed simple-icons package ships without its type file, so describe the part the template uses.
declare module "simple-icons" {
  export interface SimpleIcon {
    title: string;
    slug: string;
    hex: string;
    path: string;
  }
  export const siGoogle: SimpleIcon;
}
