// 13 Dec 2026: the app loads where each place is from the place_countries table (src/lib/places/locations-server.ts). Tests run without the live database,
// so they register the same rows from the copy frozen when the hand-kept file was retired.
import { locationsFromRows, setPlaceLocations, type PlaceCountryRow } from '@/lib/places/locations';
import fixture from './fixtures/place-countries.json';

setPlaceLocations(locationsFromRows(fixture as unknown as PlaceCountryRow[]));
