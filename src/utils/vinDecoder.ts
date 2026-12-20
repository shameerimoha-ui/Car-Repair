// VIN (Vehicle Identification Number) Decoder and helper utilities

export interface DecodedVehicleInfo {
  vin: string;
  carMake: string;
  carModel: string;
  carYear: number;
  transmissionType?: 'automatic' | 'manual';
  engineInfo?: string;
  source: 'nhtsa' | 'local_regex' | 'workshop_db';
}

const MAKE_TRANSLATIONS: Record<string, string> = {
  'TOYOTA': 'تويوتا',
  'NISSAN': 'نيسان',
  'LEXUS': 'لكزس',
  'HYUNDAI': 'هيونداي',
  'KIA': 'كيا',
  'FORD': 'فورد',
  'GMC': 'جمس (GMC)',
  'CHEVROLET': 'شفروليه',
  'HONDA': 'هوندا',
  'MERCEDES-BENZ': 'مرسيدس بنز',
  'MERCEDES': 'مرسيدس',
  'BMW': 'بي إم دبليو',
  'MAZDA': 'مازدا',
  'MITSUBISHI': 'ميتسوبيشي',
  'DODGE': 'دودج',
  'JEEP': 'جيب',
  'CHRYSLER': 'كرايسلر',
  'CADILLAC': 'كاديلك',
  'AUDI': 'أودي',
  'VOLKSWAGEN': 'فولكس فاجن',
  'PORSCHE': 'بورش',
  'INFINITI': 'إنفينيتي',
  'GENESIS': 'جينيسيس',
  'SUZUKI': 'سوزوكي',
  'SUBARU': 'سوبارو',
  'ISUZU': 'إيسوزو',
  'LAND ROVER': 'لاند روفر',
  'RANGE ROVER': 'رينج روفر',
  'JAGUAR': 'جاكوار',
  'PEUGEOT': 'بيجو',
  'RENAULT': 'رينو',
  'MG': 'أم جي (MG)',
  'CHANGAN': 'شانجان',
  'GEELY': 'جيلي',
  'HAVAL': 'هافال',
  'CHERY': 'شيري',
  'GREAT WALL': 'جريت وول'
};

const MODEL_TRANSLATIONS: Record<string, string> = {
  'CAMRY': 'كامري',
  'COROLLA': 'كورولا',
  'LAND CRUISER': 'لاند كروزر',
  'PRADO': 'برادو',
  'HILUX': 'هايلوكس',
  'YARIS': 'ياريس',
  'FORTUNER': 'فورتشنر',
  'HIGHLANDER': 'هايلايندر',
  'RAV4': 'راف فور',
  'AVALON': 'أفالون',
  'CRESTA': 'كريستا',
  'PATROL': 'باترول',
  'ALTIMA': 'ألتيما',
  'MAXIMA': 'ماكسيما',
  'SUNNY': 'صاني',
  'PATHFINDER': 'باثفايندر',
  'PATH FINDER': 'باثفايندر',
  'NAVARA': 'نافارا',
  'X-TRAIL': 'إكس تريل',
  'KICKS': 'كيكس',
  'ARMADA': 'أرمادا',
  'ACCORD': 'أكورد',
  'CIVIC': 'سيفيك',
  'CR-V': 'سي آر في',
  'PILOT': 'بايلوت',
  'TAHOE': 'تاهو',
  'SUBURBAN': 'سوبربان',
  'SILVERADO': 'سلفرادو',
  'CAPRICE': 'كابريس',
  'LUMINA': 'لومينا',
  'IMPALA': 'إمبالا',
  'MALIBU': 'ماليبو',
  'YUKON': 'يوكون',
  'SIERRA': 'سييرا',
  'ACADIA': 'أكاديا',
  'TERRAIN': 'تيرين',
  'MUSTANG': 'موستانج',
  'EXPLORER': 'إكسبلورر',
  'EXPEDITION': 'إكسبديشن',
  'F-150': 'اف 150',
  'TAURUS': 'توروس',
  'CROWN VICTORIA': 'كراون فيكتوريا',
  'EDGE': 'إيدج',
  'ELANTRA': 'إلنترا',
  'ACCENT': 'أكسنت',
  'SONATA': 'سوناتا',
  'TUCSON': 'توسان',
  'SANTA FE': 'سانتافي',
  'AZERA': 'أزيرا',
  'CRETA': 'كريتا',
  'OPTIMA': 'أوبتيما',
  'K5': 'كي 5',
  'CERATO': 'سيراتو',
  'RIO': 'ريو',
  'SPORTAGE': 'سبورتاج',
  'SORENTO': 'سورينتو',
  'CADENZA': 'كادينزا',
  'STINGER': 'ستينجر',
  'LX570': 'إل إكس 570',
  'LX600': 'إل إكس 600',
  'ES350': 'إي إس 350',
  'ES300': 'إي إس 300',
  'LS430': 'إل إس 430',
  'LS460': 'إل إس 460',
  'LS500': 'إل إس 500',
  'GX460': 'جي إكس 460',
  'RX350': 'آر إكس 350',
  'CHARGER': 'تشارجر',
  'CHALLENGER': 'تشالنجر',
  'DURANGO': 'دورانجو',
  'RAM': 'رام',
  'WRANGLER': 'رانجلر',
  'GRAND CHEROKEE': 'جراند شيروكي',
  'CHEROKEE': 'شيروكي'
};

/**
 * Validates if string fits 17-character VIN standard format
 * (Standard VIN ignores letters I, O, Q to avoid confusion with 1 and 0)
 */
export function isValidVIN(vin: string): boolean {
  const cleaned = vin.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length !== 17) return false;
  // Standard VIN regex (excludes I, O, Q)
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(cleaned);
}

/**
 * Extract 17-char VIN candidates from raw OCR or barcode text
 */
export function extractVinCandidate(text: string): string | null {
  if (!text) return null;
  const uppercaseText = text.toUpperCase().replace(/[\s\-_:]/g, '');
  
  // Try exact 17-char VIN match
  const match = uppercaseText.match(/[A-HJ-NPR-Z0-9]{17}/);
  if (match) {
    return match[0];
  }
  
  // Fallback: 17 alphanumeric string
  const fallbackMatch = uppercaseText.match(/[A-Z0-9]{17}/);
  if (fallbackMatch) {
    return fallbackMatch[0];
  }

  return null;
}

const WMI_MAKE_MAP: Record<string, string> = {
  'JT': 'تويوتا',
  '2T': 'تويوتا',
  '4T': 'تويوتا',
  '5T': 'تويوتا',
  'JTH': 'لكزس',
  'JTJ': 'لكزس',
  'JN': 'نيسان',
  '1N': 'نيسان',
  '3N': 'نيسان',
  '5N': 'نيسان',
  'JNK': 'إنفينيتي',
  'JH': 'هوندا',
  '1H': 'هوندا',
  '2H': 'هوندا',
  '5F': 'هوندا',
  'KM': 'هيونداي',
  '5NM': 'هيونداي',
  'KN': 'كيا',
  '5XY': 'كيا',
  '1FA': 'فورد',
  '1FM': 'فورد',
  '1FT': 'فورد',
  '2FM': 'فورد',
  '3FA': 'فورد',
  '1G1': 'شفروليه',
  '1GC': 'شفروليه',
  '1GN': 'شفروليه',
  '2G1': 'شفروليه',
  '3G1': 'شفروليه',
  'KL': 'شفروليه',
  '1GT': 'جمس (GMC)',
  '1GK': 'جمس (GMC)',
  '3GT': 'جمس (GMC)',
  '1G6': 'كاديلك',
  '1C4': 'جيب',
  '1J4': 'جيب',
  '2C3': 'دودج',
  '1C6': 'دودج',
  '2C4': 'كرايسلر',
  'WDB': 'مرسيدس بنز',
  'WDC': 'مرسيدس بنز',
  'WDD': 'مرسيدس بنز',
  '4JG': 'مرسيدس بنز',
  'WBA': 'بي إم دبليو',
  'WBS': 'بي إم دبليو',
  '5UX': 'بي إم دبليو',
  'WAU': 'أودي',
  'WVW': 'فولكس فاجن',
  'WP0': 'بورش',
  'WP1': 'بورش',
  'JM': 'مازدا',
  'JA': 'ميتسوبيشي',
  'MMB': 'ميتسوبيشي',
  'JSA': 'سوزوكي',
  'JF': 'سوبارو',
  'MP1': 'إيسوزو',
  'SAL': 'لاند روفر',
  'SAJ': 'جاكوار',
  'VF3': 'بيجو',
  'VF1': 'رينو',
  'LSG': 'أم جي (MG)',
  'LS4': 'شانجان',
  'LB3': 'جيلي',
  'LGW': 'هافال',
  'LVV': 'شيري'
};

const VIN_YEAR_CODE_MAP: Record<string, number> = {
  'A': 2010, 'B': 2011, 'C': 2012, 'D': 2013, 'E': 2014,
  'F': 2015, 'G': 2016, 'H': 2017, 'J': 2018, 'K': 2019,
  'L': 2020, 'M': 2021, 'N': 2022, 'P': 2023, 'R': 2024,
  'S': 2025, 'T': 2026, 'V': 2027, 'W': 2028, 'X': 2029,
  'Y': 2030, '1': 2001, '2': 2002, '3': 2003, '4': 2004,
  '5': 2005, '6': 2006, '7': 2007, '8': 2008, '9': 2009
};

/**
 * Fully offline VIN decoder using ISO 3779 WMI manufacturer prefixes
 * and the 10th-character model year code (no network requests).
 */
export async function decodeVinFromNHTSA(vin: string): Promise<DecodedVehicleInfo | null> {
  const cleanVin = vin.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleanVin.length < 2) return null;

  const prefix3 = cleanVin.slice(0, 3);
  const prefix2 = cleanVin.slice(0, 2);
  const make = WMI_MAKE_MAP[prefix3] || WMI_MAKE_MAP[prefix2];

  const yearChar = cleanVin.length >= 10 ? cleanVin[9] : '';
  const decodedYear = VIN_YEAR_CODE_MAP[yearChar] || new Date().getFullYear();

  if (!make && cleanVin.length < 10) {
    return null;
  }

  return {
    vin: cleanVin,
    carMake: make || 'غير محدد',
    carModel: '',
    carYear: decodedYear,
    transmissionType: 'automatic',
    source: 'local_regex'
  };
}
