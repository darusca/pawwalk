/**
 * walkStore.test.ts
 * Unit tests for the walk Zustand store.
 */
import { act } from '@testing-library/react-native';
import { useWalkStore } from '../../store/walkStore';
import { makeSession } from '../utils/testUtils';
import { Coordinates } from '../../types/user.types';

function resetStore() {
  act(() => {
    useWalkStore.setState({ session: null, currentLocation: null, routePoints: [] });
  });
}

const JHB: Coordinates = { latitude: -26.2041, longitude: 28.0473 };
const JHB2: Coordinates = { latitude: -26.2045, longitude: 28.0478 };
const JHB3: Coordinates = { latitude: -26.205, longitude: 28.0485 };

describe('walkStore', () => {
  beforeEach(resetStore);

  describe('initial state', () => {
    it('has null session', () => expect(useWalkStore.getState().session).toBeNull());
    it('has null location', () => expect(useWalkStore.getState().currentLocation).toBeNull());
    it('has empty route', () => expect(useWalkStore.getState().routePoints).toHaveLength(0));
  });

  describe('setSession', () => {
    it('stores a walk session', () => {
      const session = makeSession();
      act(() => {
        useWalkStore.getState().setSession(session);
      });
      expect(useWalkStore.getState().session?.bookingId).toBe('booking-1');
    });

    it('replaces an existing session', () => {
      act(() => {
        useWalkStore.getState().setSession(makeSession({ bookingId: 'booking-1' }));
        useWalkStore.getState().setSession(makeSession({ bookingId: 'booking-2' }));
      });
      expect(useWalkStore.getState().session?.bookingId).toBe('booking-2');
    });
  });

  describe('setCurrentLocation', () => {
    it('updates the current location', () => {
      act(() => {
        useWalkStore.getState().setCurrentLocation(JHB);
      });
      expect(useWalkStore.getState().currentLocation).toEqual(JHB);
    });

    it('overwrites a previous location', () => {
      act(() => {
        useWalkStore.getState().setCurrentLocation(JHB);
        useWalkStore.getState().setCurrentLocation(JHB2);
      });
      expect(useWalkStore.getState().currentLocation).toEqual(JHB2);
    });
  });

  describe('addRoutePoint', () => {
    it('adds a coordinate to the route', () => {
      act(() => {
        useWalkStore.getState().addRoutePoint(JHB);
      });
      expect(useWalkStore.getState().routePoints).toHaveLength(1);
      expect(useWalkStore.getState().routePoints[0]).toEqual(JHB);
    });

    it('appends — does not replace previous points', () => {
      act(() => {
        useWalkStore.getState().addRoutePoint(JHB);
        useWalkStore.getState().addRoutePoint(JHB2);
        useWalkStore.getState().addRoutePoint(JHB3);
      });
      const { routePoints } = useWalkStore.getState();
      expect(routePoints).toHaveLength(3);
      expect(routePoints[0]).toEqual(JHB);
      expect(routePoints[2]).toEqual(JHB3);
    });

    it('preserves order of insertion', () => {
      const points = [JHB, JHB2, JHB3];
      act(() => {
        points.forEach((p) => useWalkStore.getState().addRoutePoint(p));
      });
      useWalkStore.getState().routePoints.forEach((p, i) => {
        expect(p).toEqual(points[i]);
      });
    });
  });

  describe('resetWalk', () => {
    it('clears session, location and route', () => {
      act(() => {
        useWalkStore.getState().setSession(makeSession());
        useWalkStore.getState().setCurrentLocation(JHB);
        useWalkStore.getState().addRoutePoint(JHB);
        useWalkStore.getState().addRoutePoint(JHB2);
        useWalkStore.getState().resetWalk();
      });

      const { session, currentLocation, routePoints } = useWalkStore.getState();
      expect(session).toBeNull();
      expect(currentLocation).toBeNull();
      expect(routePoints).toHaveLength(0);
    });

    it('is safe to call on a fresh store', () => {
      expect(() => {
        act(() => {
          useWalkStore.getState().resetWalk();
        });
      }).not.toThrow();
    });
  });

  describe('live walk simulation', () => {
    it('accumulates route points as GPS arrives', () => {
      const gpsStream = [JHB, JHB2, JHB3];

      act(() => {
        useWalkStore.getState().setSession(makeSession({ route: [] }));
        gpsStream.forEach((coords) => {
          useWalkStore.getState().setCurrentLocation(coords);
          useWalkStore.getState().addRoutePoint(coords);
        });
      });

      expect(useWalkStore.getState().routePoints).toHaveLength(3);
      expect(useWalkStore.getState().currentLocation).toEqual(JHB3);
    });
  });
});
