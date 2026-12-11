export type DoctorStatus = 'available' | 'off' | 'lunch' | 'busy';

export interface Specialty {
  id: string;
  name: string;
  short: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialtyId: string;
  experience: number;
  schedule: string;
  hours: string;
  /** Working hours start, “HH:MM” — the booking calendar uses these. */
  workStart?: string;
  /** Working hours end, “HH:MM”. */
  workEnd?: string;
  /** Working days (0 = Yakshanba … 6 = Shanba). Empty/undefined = Du–Sha. */
  workDays?: number[];
  price: number;
  photo: string;
  status: DoctorStatus;
  bio: string;
  education: string;
}

export interface LabCategory {
  id: string;
  name: string;
}

export interface LabTest {
  id: string;
  name: string;
  categoryId: string;
  price: number;
  turnaroundLabel: string;
  turnaroundHours: number;
  fasting: boolean;
  prep: string[];
  note: string;
}

export interface Ward {
  id: string;
  name: string;
  tagline: string;
  price: number;
  area: string;
  capacity: string;
  included: string[];
  excluded: string[];
  photos: string[];
}

export interface Hotspot {
  id: string;
  zone: string;
  specialtyId: string;
  title: string;
  text: string;
  cta: string;
  position: [number, number, number];
}

export interface Facility {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface InstagramVideo {
  id: string;
  title: string;
  caption: string;
  thumbnail: string;
  instagramUrl: string;
}

export type InfographicTemplate = 'lab-prep' | 'symptom-guide' | 'ward-compare' | 'image';

export interface Infographic {
  id: string;
  title: string;
  description: string;
  template: InfographicTemplate;
  image: string;
}

export interface ClinicInfo {
  name: string;
  tagline: string;
  phone: string;
  phone2: string;
  emergency: string;
  address: string;
  landmark: string;
  hours: string;
  logo: string;
  mapCoords: string;
  mapUrl: string;
  mapEmbed: string;
  instagram: string;
}

export interface AppointmentRequest {
  id: string;
  doctorId: string;
  doctorName: string;
  patientName: string;
  phone: string;
  preferredTime: string;
  createdAt: string;
  status: 'new' | 'confirmed' | 'done';
}

export interface Settings {
  adminPin: string;
}

export interface MediaAssets {
  bodyModelUrl: string;
  luxModelUrl: string;
  superLuxModelUrl: string;
}

export interface AppData {
  clinic: ClinicInfo;
  specialties: Specialty[];
  doctors: Doctor[];
  labCategories: LabCategory[];
  labTests: LabTest[];
  wards: Ward[];
  hotspots: Hotspot[];
  facilities: Facility[];
  videos: InstagramVideo[];
  infographics: Infographic[];
  requests: AppointmentRequest[];
  settings: Settings;
  assets: MediaAssets;
}

export interface Room3DAsset {
  luxUrl: string;
  superLuxUrl: string;
  bodyModelUrl: string;
}
