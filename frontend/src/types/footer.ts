export interface FooterLink {
  key: string
  label: string
  url: string
}

export interface FooterResponse {
  links: FooterLink[]
}
