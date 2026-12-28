import { packages, site, type PackageId } from '../config/site';

const encode = (s: string) => encodeURIComponent(s).replace(/'/g, '%27');

export const whatsappUrl = `https://wa.me/${site.whatsapp}`;

export const packageUrl = (id: PackageId): string =>
  `${whatsappUrl}?text=${encode(`Hi EYzii, I'm interested in the ${packages[id].name} package.`)}`;

/** 601151708303 -> +60 11-5170 8303 */
export const whatsappDisplay = site.whatsapp.replace(/^(60)(\d{2})(\d{4})(\d+)$/, '+$1 $2-$3 $4');
