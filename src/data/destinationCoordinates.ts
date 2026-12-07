export type LatLng = { lat: number; lng: number };

// Coordinates for map routing/markers, keyed by the destination names used in package routes.
// Source: OpenStreetMap Nominatim (Oct 2026). Towns use the town centre; national parks and
// reserves use the safari entrance or gateway village so road routing can reach them.
export const destinationCoordinates: Record<string, LatLng> = {
  Anuradhapura: { lat: 8.335, lng: 80.4106 },
  "Arugam Bay": { lat: 6.8469, lng: 81.8307 },
  // Seasonal: Arugam Bay (May–Oct) or Hiriketiya (Nov–Apr); mapped to Arugam Bay.
  "Arugam Bay / Hiriketiya": { lat: 6.8469, lng: 81.8307 },
  Batticaloa: { lat: 7.7356, lng: 81.6942 },
  Bentota: { lat: 6.4259, lng: 79.9956 },
  "Bentota / Beruwala": { lat: 6.4259, lng: 79.9956 },
  Bundala: { lat: 6.2099, lng: 81.2252 }, // Bundala National Park
  Chilaw: { lat: 7.5763, lng: 79.7954 },
  Colombo: { lat: 6.9271, lng: 79.8612 },
  Dambulla: { lat: 7.8742, lng: 80.6511 },
  "Dambulla (Kandalama)": { lat: 7.8713, lng: 80.7077 }, // Heritance Kandalama
  "Elephant Pass": { lat: 9.5249, lng: 80.4055 },
  Ella: { lat: 6.8667, lng: 81.0466 },
  "Gal Oya": { lat: 7.2194, lng: 81.5449 }, // Inginiyagala, park gateway
  Galaha: { lat: 7.1975, lng: 80.6696 },
  Galle: { lat: 6.0535, lng: 80.221 },
  Habarana: { lat: 8.0423, lng: 80.7565 },
  Hantana: { lat: 7.2655, lng: 80.6334 },
  Haputale: { lat: 6.7682, lng: 80.9602 },
  // Tea-estate stay between the two; mapped to Hatton.
  "Hatton / Nuwara Eliya": { lat: 6.8916, lng: 80.5985 },
  "Horton Plains": { lat: 6.8067, lng: 80.8021 },
  Idalgashinna: { lat: 6.7794, lng: 80.8969 },
  Jaffna: { lat: 9.6651, lng: 80.0093 },
  Kalutara: { lat: 6.5853, lng: 79.9633 },
  Kandy: { lat: 7.2906, lng: 80.6337 },
  Kelaniya: { lat: 6.9502, lng: 79.9172 },
  Kitulgala: { lat: 6.9979, lng: 80.4085 },
  "Knuckles Range": { lat: 7.3592, lng: 80.8493 }, // trekking base on the Hunnasgiriya–Meemure road
  Kosgoda: { lat: 6.3386, lng: 80.0289 },
  Kumana: { lat: 6.6519, lng: 81.7703 }, // Okanda entrance
  Mannar: { lat: 8.9813, lng: 79.9044 },
  Matale: { lat: 7.472, lng: 80.6234 },
  Mihintale: { lat: 8.3583, lng: 80.5122 },
  Minneriya: { lat: 8.0327, lng: 80.8236 }, // park entrance, Habarana–Polonnaruwa road
  Mirissa: { lat: 5.9494, lng: 80.4558 },
  Nainativu: { lat: 9.6034, lng: 79.7679 }, // island, reached by ferry
  Negombo: { lat: 7.2094, lng: 79.8331 },
  Nilaveli: { lat: 8.6815, lng: 81.1916 },
  "Nuwara Eliya": { lat: 6.974, lng: 80.767 },
  Pasikudah: { lat: 7.9224, lng: 81.5651 },
  "Point Pedro": { lat: 9.8241, lng: 80.2362 },
  Polhena: { lat: 5.9395, lng: 80.5242 },
  Polonnaruwa: { lat: 7.9395, lng: 81.0003 },
  Ramboda: { lat: 7.0557, lng: 80.7004 },
  Rekawa: { lat: 6.0548, lng: 80.8574 },
  Ritigala: { lat: 8.109, lng: 80.6568 },
  Sigiriya: { lat: 7.9568, lng: 80.7603 },
  Sinharaja: { lat: 6.443, lng: 80.4204 }, // Kudawa entrance
  Tangalle: { lat: 6.0251, lng: 80.7949 },
  Trincomalee: { lat: 8.5764, lng: 81.2345 },
  Udawalawe: { lat: 6.4242, lng: 80.8173 },
  Ussangoda: { lat: 6.0992, lng: 80.9888 },
  Wilpattu: { lat: 8.3042, lng: 80.1484 }, // Hunuwilagama entrance
  Yala: { lat: 6.2764, lng: 81.403 }, // Palatupana entrance
  Weligama: { lat: 5.975, lng: 80.4297 },
  Hiriketiya: { lat: 5.9614, lng: 80.7083 },
  Hatton: { lat: 6.8916, lng: 80.5955 },
  Mahiyanganaya: { lat: 7.3197, lng: 80.9876 },
  Knuckles: { lat: 7.3592, lng: 80.8493 }, // same as "Knuckles Range"
  Pasikuda: { lat: 7.9224, lng: 81.5651 }, // same as Pasikudah
  Tissamaharama: { lat: 6.2786, lng: 81.2875 }, // gateway town for Yala and Bundala
  Deniyaya: { lat: 6.3412, lng: 80.5592 }, // southern gateway to Sinharaja
  Katunayake: { lat: 7.1697, lng: 79.8846 }, // airport town
  Delft: { lat: 9.5167, lng: 79.6894 }, // island off Jaffna, reached by ferry from Kurikadduwan
  Kalpitiya: { lat: 8.2295, lng: 79.759 },
  Hikkaduwa: { lat: 6.1395, lng: 80.1063 },
  Kataragama: { lat: 6.4134, lng: 81.3346 },
  Wasgamuwa: { lat: 7.745, lng: 80.935 }, // approx. main park entrance, east of the Mahaweli
};

/** Stops reached by boat: left out of road routing and joined to the previous stop with a dashed line. */
export const ferryOnlyDestinations = new Set<string>(["Nainativu", "Delft"]);
