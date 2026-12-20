// Location fields and currency that change with the selected country.

const SL_DISTRICTS_BY_PROVINCE = {
  Western: ['Colombo', 'Gampaha', 'Kalutara'],
  Central: ['Kandy', 'Matale', 'Nuwara Eliya'],
  Southern: ['Galle', 'Matara', 'Hambantota'],
  Northern: ['Jaffna', 'Kilinochchi', 'Mannar', 'Vavuniya', 'Mullaitivu'],
  Eastern: ['Batticaloa', 'Ampara', 'Trincomalee'],
  'North Western': ['Kurunegala', 'Puttalam'],
  'North Central': ['Anuradhapura', 'Polonnaruwa'],
  Uva: ['Badulla', 'Monaragala'],
  Sabaragamuwa: ['Ratnapura', 'Kegalle'],
}

const INDIA_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep',
  'Puducherry',
]

const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware',
  'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas',
  'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi',
  'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York',
  'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island',
  'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington',
  'West Virginia', 'Wisconsin', 'Wyoming',
]

// region = first field (e.g. Province), area = second field (e.g. District).
// options: dropdown list. Without options the field is free text.
const LOCATION_FIELDS = {
  'Sri Lanka': {
    region: { label: 'Province', options: Object.keys(SL_DISTRICTS_BY_PROVINCE), required: true },
    area: { label: 'District', optionsFor: (province) => SL_DISTRICTS_BY_PROVINCE[province] ?? [], required: true },
  },
  India: {
    region: { label: 'State / Union Territory', options: INDIA_STATES, required: true },
    area: { label: 'District' },
  },
  'United States': {
    region: { label: 'State', options: US_STATES, required: true },
    area: { label: 'County' },
  },
  'United Kingdom': {
    region: { label: 'Country', options: ['England', 'Scotland', 'Wales', 'Northern Ireland'], required: true },
    area: { label: 'County' },
  },
  Australia: {
    region: {
      label: 'State / Territory',
      options: [
        'Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia',
        'Tasmania', 'Victoria', 'Western Australia',
      ],
      required: true,
    },
  },
  Canada: {
    region: {
      label: 'Province / Territory',
      options: [
        'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador',
        'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island', 'Quebec',
        'Saskatchewan', 'Yukon',
      ],
      required: true,
    },
  },
  'United Arab Emirates': {
    region: {
      label: 'Emirate',
      options: ['Abu Dhabi', 'Ajman', 'Dubai', 'Fujairah', 'Ras Al Khaimah', 'Sharjah', 'Umm Al Quwain'],
      required: true,
    },
  },
  Maldives: { region: { label: 'Atoll' } },
  Singapore: {},
}

const DEFAULT_FIELDS = {
  region: { label: 'State / Province' },
  area: { label: 'District / Area' },
}

// Which location fields to show for a country. A missing field is hidden.
export function getLocationFields(country) {
  return LOCATION_FIELDS[country] ?? DEFAULT_FIELDS
}

// Default currency per country. The admin can still pick another one.
const COUNTRY_CURRENCY = {
  'Sri Lanka': 'LKR', India: 'INR', 'United Kingdom': 'GBP', 'United States': 'USD', Australia: 'AUD',
  Canada: 'CAD', 'New Zealand': 'NZD', 'United Arab Emirates': 'AED', 'Saudi Arabia': 'SAR', Qatar: 'QAR',
  Kuwait: 'KWD', Oman: 'OMR', Bahrain: 'BHD', Maldives: 'MVR', Bangladesh: 'BDT', Pakistan: 'PKR', Nepal: 'NPR',
  Bhutan: 'BTN', Singapore: 'SGD', Malaysia: 'MYR', Thailand: 'THB', Indonesia: 'IDR', Philippines: 'PHP',
  Vietnam: 'VND', China: 'CNY', Japan: 'JPY', 'South Korea': 'KRW', 'South Africa': 'ZAR', Kenya: 'KES',
  Nigeria: 'NGN', Egypt: 'EGP', Switzerland: 'CHF', Norway: 'NOK', Sweden: 'SEK', Denmark: 'DKK',
  Poland: 'PLN', Russia: 'RUB', Turkey: 'TRY', Brazil: 'BRL', Mexico: 'MXN',
  // Euro countries
  Austria: 'EUR', Belgium: 'EUR', Cyprus: 'EUR', Estonia: 'EUR', Finland: 'EUR', France: 'EUR', Germany: 'EUR',
  Greece: 'EUR', Ireland: 'EUR', Italy: 'EUR', Latvia: 'EUR', Lithuania: 'EUR', Luxembourg: 'EUR', Malta: 'EUR',
  Netherlands: 'EUR', Portugal: 'EUR', Slovakia: 'EUR', Slovenia: 'EUR', Spain: 'EUR', Croatia: 'EUR',
}

export function getDefaultCurrency(country) {
  return COUNTRY_CURRENCY[country] ?? ''
}

// Every currency the browser knows, e.g. { code: 'LKR', label: 'LKR - Sri Lankan Rupee' }.
const currencyNames = new Intl.DisplayNames(['en'], { type: 'currency' })
export const CURRENCIES = Intl.supportedValuesOf('currency').map((code) => ({
  code,
  label: `${code} - ${currencyNames.of(code)}`,
}))

// 450000000, 'GBP' -> '£450,000,000.00'
export function formatMoney(value, currency) {
  if (value === '' || value === null || value === undefined) return '—'
  if (!currency) return Number(value).toLocaleString()
  return new Intl.NumberFormat('en', { style: 'currency', currency }).format(value)
}

export function getCurrencySymbol(currency) {
  if (!currency) return ''
  const parts = new Intl.NumberFormat('en', { style: 'currency', currency }).formatToParts(0)
  return parts.find((p) => p.type === 'currency')?.value ?? currency
}
