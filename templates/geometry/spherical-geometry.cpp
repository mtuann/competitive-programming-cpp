// Template: geometry on a sphere with unit 3D vectors (great-circle distance, great circles, arcs, spherical caps)
// Signal: "the earth is a sphere of radius R", latitude / longitude input, "shortest route along the surface",
//         "flight path", "within distance d of an airport / station on the globe".
// Assumes: points on the unit sphere as long double 3D vectors; latitude and longitude in degrees (latitude
//          -90..90, longitude any). An arc is the MINOR arc between two points that are neither equal nor
//          antipodal (for antipodal points every great circle through them is shortest). Real input: every
//          decision uses the tolerance EPS on unit-vector quantities (angles in radians).
// Exposes: V3 with + - * , dot, cross, norm, unit; from_lat_lon; central_angle (atan2 of |u x v| and u . v);
//          haversine_angle (from degrees); gc_normal (the plane of the great circle through u and v);
//          gc_intersect (the two antipodal common points of two great circles); on_arc (p on the minor arc a -> b);
//          cap_arc_intervals (the parts of the arc a -> b inside a spherical cap, as intervals of arc length);
//          cap_circle_intersect (common points of two cap boundaries); flight_paths (ICPC WF 2012 J).
// Complexity: O(1) per primitive; flight_paths O(N^5 log N) for N airports (O(N^4) arcs, O(N) caps each, a sort).
// Main trap: acos(u . v) for nearby points (u . v rounds to 1, the distance to 0) and for nearly antipodal points;
//            a "minor arc" between antipodal points; deciding "on the arc" with angles instead of orientations.
// Demo input: ICPC WF 2012 J Shortest Flight Path, test cases until end of file: "N R", N lines "longitude
//             latitude", Q, Q lines "s t c" (airports 1-based, distances in km, earth radius 6370 km).
// Demo output: "Case k:" and per query the shortest length with 3 decimals, or "impossible".
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/circles/#circles-on-a-sphere

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

using ld = long double;
const ld PI = acosl(-1.0L);
const ld EPS = 1e-9L;

struct V3 {
    ld x, y, z;
};
V3 operator+(V3 a, V3 b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
V3 operator-(V3 a, V3 b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
V3 operator*(V3 a, ld k) { return {a.x * k, a.y * k, a.z * k}; }
ld dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
V3 cross(V3 a, V3 b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
ld norm(V3 a) { return sqrtl(dot(a, a)); }
V3 unit(V3 a) { return a * (1 / norm(a)); }

// latitude phi (north positive), longitude lambda (east positive), in degrees
V3 from_lat_lon(ld lat_deg, ld lon_deg) {
    ld la = lat_deg * PI / 180, lo = lon_deg * PI / 180;
    return {cosl(la) * cosl(lo), cosl(la) * sinl(lo), sinl(la)};
}

// angle at the center between unit vectors u and v, in [0, pi]; multiply by the radius for the distance
ld central_angle(V3 u, V3 v) { return atan2l(norm(cross(u, v)), dot(u, v)); }

// the same angle from degrees: hav(theta) = hav(dphi) + cos(phi1) cos(phi2) hav(dlambda)
ld haversine_angle(ld lat1, ld lon1, ld lat2, ld lon2) {
    ld p1 = lat1 * PI / 180, p2 = lat2 * PI / 180, dp = p2 - p1, dl = (lon2 - lon1) * PI / 180;
    ld h = sinl(dp / 2) * sinl(dp / 2) + cosl(p1) * cosl(p2) * sinl(dl / 2) * sinl(dl / 2);
    return 2 * asinl(sqrtl(min((ld)1, max((ld)0, h))));
}

// unit normal of the plane through the origin, u and v (u, v not equal, not antipodal)
V3 gc_normal(V3 u, V3 v) { return unit(cross(u, v)); }

// common points of the great circles with normals n1, n2: 2 antipodal points, or 0 if the circles are the same
int gc_intersect(V3 n1, V3 n2, V3 &p, V3 &q) {
    V3 d = cross(n1, n2);
    if (norm(d) < EPS) return 0;
    p = unit(d);
    q = p * -1;
    return 2;
}

// is p (a unit vector) on the minor arc from a to b? Both orientation tests use n = a x b: p is on the plane of
// the arc and is reached from a, and reaches b, turning the same way as the arc
bool on_arc(V3 p, V3 a, V3 b) {
    V3 n = cross(a, b);
    ld s = norm(n);
    if (fabsl(dot(p, n)) > EPS * s) return false;
    return dot(cross(a, p), n) >= -EPS * s && dot(cross(p, b), n) >= -EPS * s;
}

// the points of the minor arc a -> b (length L = central_angle(a, b)) at arc length t are cos t a + sin t w;
// the cap {x : x . c >= cos rho} keeps the t with A cos(t - phi) >= cos rho. Returns the kept parts of [0, L]
// as intervals of arc length (two of them only when rho > pi / 2)
vector<pair<ld, ld>> cap_arc_intervals(V3 a, V3 b, V3 c, ld rho) {
    ld L = central_angle(a, b);
    V3 w = unit(b - a * dot(a, b));
    ld ca = dot(a, c), cw = dot(w, c), A = hypotl(ca, cw), k = cosl(rho);
    if (k <= -A) return {{0, L}};  // the whole great circle is in the cap
    if (k > A) return {};          // the great circle misses the cap
    ld phi = atan2l(cw, ca), del = acosl(min((ld)1, k / A));
    vector<pair<ld, ld>> out;
    for (int s = -1; s <= 1; ++s) {  // the kept set is [phi - del, phi + del] modulo 2 pi
        ld l = max((ld)0, phi - del + 2 * PI * s), h = min(L, phi + del + 2 * PI * s);
        if (l <= h) out.push_back({l, h});
    }
    return out;
}

// common points of the boundaries of two caps with the same angular radius rho (x . ci = x . cj = cos rho):
// x = alpha (ci + cj) + gamma (ci x cj). Returns the number of points (0, 1 or 2); gamma^2 within 1e-12 of 0 is a
// tangency (the two points are then less than about 1e-6 rad apart)
int cap_circle_intersect(V3 ci, V3 cj, ld rho, V3 out[2]) {
    V3 n = cross(ci, cj);
    ld n2 = dot(n, n), g = dot(ci, cj);
    if (n2 < EPS * EPS) return 0;  // same or antipodal centers
    ld alpha = cosl(rho) / (1 + g), gam2 = (1 - 2 * alpha * alpha * (1 + g)) / n2;
    V3 m = (ci + cj) * alpha;
    if (gam2 < -1e-12L) return 0;
    if (gam2 <= 1e-12L) { out[0] = unit(m); return 1; }  // tangent: sqrt of rounding noise would split the point
    ld gam = sqrtl(gam2);
    out[0] = unit(m + n * gam);
    out[1] = unit(m - n * gam);
    return 2;
}

// ICPC WF 2012 J: shortest flight between airports when the plane must stay within R of an airport and can fly at
// most c between refuelings (only at airports). Answers in km, -1 for "impossible".
vector<ld> flight_paths(const vector<pair<ld, ld>> &lon_lat, ld R, const vector<array<int, 3>> &queries,
                        ld earth = 6370) {
    int N = (int)lon_lat.size();
    ld rho = R / earth;
    vector<V3> c(N), pts;
    for (int i = 0; i < N; ++i) c[i] = from_lat_lon(lon_lat[i].second, lon_lat[i].first), pts.push_back(c[i]);
    for (int i = 0; i < N; ++i)  // the corners of the region: where two safety circles cross
        for (int j = i + 1; j < N; ++j) {
            V3 out[2];
            int k = cap_circle_intersect(c[i], c[j], rho, out);
            for (int t = 0; t < k; ++t) pts.push_back(out[t]);
        }
    int V = (int)pts.size();
    const ld INF = 1e30L;
    vector<vector<ld>> w(V, vector<ld>(V, INF));
    for (int i = 0; i < V; ++i) {
        w[i][i] = 0;
        for (int j = i + 1; j < V; ++j) {
            ld L = central_angle(pts[i], pts[j]);
            if (L < EPS) { w[i][j] = w[j][i] = 0; continue; }
            if (L > PI - 1e-7L) continue;  // antipodal: no unique minor arc
            vector<pair<ld, ld>> iv;
            for (int a = 0; a < N; ++a)
                for (auto p : cap_arc_intervals(pts[i], pts[j], c[a], rho)) iv.push_back(p);
            sort(iv.begin(), iv.end());
            ld cur = 0;
            for (auto [lo, hi] : iv)
                if (lo <= cur + 1e-8L) cur = max(cur, hi);
            if (cur >= L - 1e-8L) w[i][j] = w[j][i] = L * earth;
        }
    }
    vector<vector<ld>> D(N, vector<ld>(N, INF));  // shortest flight without a stop, from airport s
    for (int s = 0; s < N; ++s) {
        vector<ld> d(V, INF);
        vector<char> done(V, 0);
        d[s] = 0;
        for (int it = 0; it < V; ++it) {
            int u = -1;
            for (int x = 0; x < V; ++x)
                if (!done[x] && (u < 0 || d[x] < d[u])) u = x;
            if (d[u] >= INF) break;
            done[u] = 1;
            for (int x = 0; x < V; ++x) d[x] = min(d[x], d[u] + w[u][x]);
        }
        for (int t = 0; t < N; ++t) D[s][t] = d[t];
    }
    vector<ld> ans;
    for (auto [s, t, cap] : queries) {  // Dijkstra over airports, legs of length <= cap
        vector<ld> d(N, INF);
        vector<char> done(N, 0);
        d[s] = 0;
        for (int it = 0; it < N; ++it) {
            int u = -1;
            for (int x = 0; x < N; ++x)
                if (!done[x] && (u < 0 || d[x] < d[u])) u = x;
            if (d[u] >= INF) break;
            done[u] = 1;
            for (int x = 0; x < N; ++x)
                if (D[u][x] <= cap) d[x] = min(d[x], d[u] + D[u][x]);
        }
        ans.push_back(d[t] >= INF ? -1 : d[t]);
    }
    return ans;
}

int main() {
    int N, cs = 0;
    ld R;
    while (cin >> N >> R) {
        vector<pair<ld, ld>> a(N);
        for (auto &[lo, la] : a) cin >> lo >> la;
        int Q;
        cin >> Q;
        vector<array<int, 3>> q(Q);
        for (auto &[s, t, c] : q) cin >> s >> t >> c, --s, --t;
        printf("Case %d:\n", ++cs);
        for (ld x : flight_paths(a, R, q))
            if (x < 0) printf("impossible\n");
            else printf("%.3Lf\n", x);
    }
    return 0;
}
