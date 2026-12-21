const customerPhotoPathPattern =
  /^customer-photos\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(?:jpg|png|webp)$/;

export function isCustomerPhotoPathname(value: unknown): value is string {
  return typeof value === 'string' && customerPhotoPathPattern.test(value);
}

export function getCustomerPhotoSrc(imageUrl: string) {
  if (!isCustomerPhotoPathname(imageUrl)) return imageUrl;
  return `/api/customer-photos?pathname=${encodeURIComponent(imageUrl)}`;
}
