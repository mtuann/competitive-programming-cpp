// Stress test for minkowski-sum-convex.cpp.
// Reference: the definition itself - the convex hull of every pairwise vertex sum. That route shares
// no code with the merge (no angle order, no lowest vertex, no two pointers), so the two agreeing is
// real evidence.
// Checks, on every case: the merge equals the brute force vertex for vertex (both are normalized, so
// the lists must be identical), the result is counter-clockwise and strictly convex, it has at most
// |P| + |Q| vertices, and P + Q == Q + P.
#define main template_demo_main
#include "minkowski-sum-convex.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>
#include <string>

using ll = long long;

static bool lex_less(const Point &a, const Point &b) { return a.x != b.x ? a.x < b.x : a.y < b.y; }

// Andrew's monotone chain, strict (collinear points dropped), normalized like the template's output.
static vector<Point> hull_of(vector<Point> p) {
    sort(p.begin(), p.end(), lex_less);
    p.erase(unique(p.begin(), p.end(), [](const Point &a, const Point &b) { return a == b; }), p.end());
    if (p.size() < 3) {
        rotate_lowest_vertex(p);
        return p;
    }
    vector<Point> h(2 * p.size());
    int k = 0;
    for (size_t i = 0; i < p.size(); ++i) {
        while (k >= 2 && cross(h[k - 2], h[k - 1], p[i]) <= 0) --k;
        h[k++] = p[i];
    }
    for (int i = static_cast<int>(p.size()) - 2, t = k + 1; i >= 0; --i) {
        while (k >= t && cross(h[k - 2], h[k - 1], p[i]) <= 0) --k;
        h[k++] = p[i];
    }
    h.resize(k - 1);
    rotate_lowest_vertex(h);
    return h;
}

static vector<Point> brute_sum(const vector<Point> &P, const vector<Point> &Q) {
    vector<Point> s;
    s.reserve(P.size() * Q.size());
    for (const Point &a : P)
        for (const Point &b : Q) s.push_back(a + b);
    return hull_of(s);
}

static string show(const vector<Point> &v) {
    string s;
    for (const Point &p : v) s += "(" + to_string(p.x) + "," + to_string(p.y) + ")";
    return s.empty() ? "<empty>" : s;
}

static long long failures = 0;

static void check(const vector<Point> &P, const vector<Point> &Q, const char *tag) {
    vector<Point> got = minkowski_sum_convex(P, Q);
    vector<Point> want = brute_sum(P, Q);
    if (show(got) != show(want)) {
        printf("FAIL %s\n  P    %s\n  Q    %s\n  got  %s\n  want %s\n", tag, show(P).c_str(),
               show(Q).c_str(), show(got).c_str(), show(want).c_str());
        ++failures;
        return;
    }
    // commutative
    if (show(minkowski_sum_convex(Q, P)) != show(got)) {
        printf("FAIL %s: P + Q != Q + P\n", tag);
        ++failures;
        return;
    }
    // at most |P| + |Q| vertices, because every edge of the sum comes from an edge of P or of Q
    size_t np = compress_convex_polygon(P).size(), nq = compress_convex_polygon(Q).size();
    if (got.size() > np + nq) {
        printf("FAIL %s: %zu vertices from %zu + %zu\n", tag, got.size(), np, nq);
        ++failures;
        return;
    }
    // counter-clockwise and strictly convex (no collinear vertex survives)
    if (got.size() >= 3) {
        for (size_t i = 0; i < got.size(); ++i) {
            i128 c = cross(got[i], got[(i + 1) % got.size()], got[(i + 2) % got.size()]);
            if (c <= 0) {
                printf("FAIL %s: not strictly convex at %zu\n  got %s\n", tag, i, show(got).c_str());
                ++failures;
                return;
            }
        }
    }
}

static void fixed_cases() {
    vector<vector<Point>> shapes = {
        {{0, 0}},                                       // a single point
        {{0, 0}, {3, 0}},                               // horizontal segment
        {{0, 0}, {0, 3}},                               // vertical segment
        {{0, 0}, {2, 1}},                               // slanted segment
        {{2, 1}, {0, 0}},                               // the same segment, other end first
        {{0, 0}, {1, 0}, {1, 1}, {0, 1}},               // unit square
        {{1, 1}, {0, 1}, {0, 0}, {1, 0}},               // the same square, rotated start
        {{0, 1}, {1, 1}, {1, 0}, {0, 0}},               // the same square, CLOCKWISE
        {{0, 0}, {2, 0}, {0, 2}},                       // right triangle
        {{0, 0}, {1, 0}, {2, 0}, {2, 1}, {0, 1}},       // a vertex in the middle of an edge
        {{0, 0}, {0, 0}, {1, 0}, {1, 1}, {0, 1}},       // a repeated vertex
        {{-5, -5}, {5, -5}, {5, 5}, {-5, 5}},           // a square around the origin
        // The bottom edge is horizontal AND the list starts at its RIGHT end: the lowest vertex must
        // be chosen by y and then by x, or the edge directions do not come out sorted.
        {{2, 0}, {2, 2}, {0, 2}, {0, 0}},
        {{3, 0}, {3, 1}, {1, 3}, {0, 3}, {0, 0}},
        // Collinear vertices split across the wrap-around joint, which the forward scan never sees.
        {{1, 0}, {2, 0}, {2, 1}, {0, 1}, {0, 0}},
        {{1, 0}, {3, 0}, {3, 2}, {0, 2}, {0, 0}},
    };
    for (size_t a = 0; a < shapes.size(); ++a)
        for (size_t b = 0; b < shapes.size(); ++b) {
            string tag = "shape " + to_string(a) + " + " + to_string(b);
            check(shapes[a], shapes[b], tag.c_str());
        }

    // the worked example of the topic page: a square plus a triangle has five edge directions
    vector<Point> sq = {{0, 0}, {4, 0}, {4, 4}, {0, 4}};
    vector<Point> tri = {{0, 0}, {3, 0}, {0, 3}};
    vector<Point> sum = minkowski_sum_convex(sq, tri);
    assert(sum.size() == 5);
    assert((sum[0] == Point{0, 0}));

    // a polygon plus a single point is a translation
    vector<Point> moved = minkowski_sum_convex(sq, {{7, -2}});
    assert(moved.size() == 4);
    assert((moved[0] == Point{7, -2}));

    // P + (-P) is centrally symmetric and contains the origin: the collision test of the page
    vector<Point> neg;
    for (const Point &p : tri) neg.push_back({-p.x, -p.y});
    vector<Point> diff = minkowski_sum_convex(tri, neg);
    assert(diff.size() == 6);

    // The exact-integer bound. At the limit of Codeforces 1195F (|x|, |y| <= 1e9) the sum reaches
    // 2e9, differences of those reach 4e9, and their products reach 1.6e19 - past the 9.22e18 that a
    // signed 64-bit integer holds. The expected octagon is written out literally, so this case stays
    // meaningful even if cross() itself is wrong (comparing against a brute force that shares the
    // same cross() would not).
    const ll C = 1000000000LL;
    vector<Point> big1 = {{-C, -C}, {C, -C}, {C, C}, {-C, C}};   // square, edge angles 0/90/180/270
    vector<Point> big2 = {{-C, 0}, {0, -C}, {C, 0}, {0, C}};     // diamond, edge angles 45/135/225/315
    vector<Point> octagon = minkowski_sum_convex(big1, big2);
    vector<Point> want_octagon = {{-C, -2 * C}, {C, -2 * C}, {2 * C, -C}, {2 * C, C},
                                  {C, 2 * C},   {-C, 2 * C}, {-2 * C, C}, {-2 * C, -C}};
    if (show(octagon) != show(want_octagon)) {
        printf("FAIL huge coordinates\n  got  %s\n  want %s\n", show(octagon).c_str(),
               show(want_octagon).c_str());
        ++failures;
    }
    check(big1, big2, "huge coordinates vs brute force");

    // Two squares at +-1e9 sum to a square at +-2e9, whose edges are 4e9 long; the compression step
    // then forms cross products of 1.6e19, which is where a 64-bit cross product loses the sign.
    vector<Point> big_square = minkowski_sum_convex(big1, big1);
    vector<Point> want_square = {{-2 * C, -2 * C}, {2 * C, -2 * C}, {2 * C, 2 * C}, {-2 * C, 2 * C}};
    if (show(big_square) != show(want_square)) {
        printf("FAIL square + square at 1e9\n  got  %s\n  want %s\n", show(big_square).c_str(),
               show(want_square).c_str());
        ++failures;
    }
    vector<Point> big_tri = {{-C, -C}, {C, -C}, {0, C}};
    check(big_square, big_tri, "square at 2e9 plus a triangle at 1e9");

    // A four-way sum at the limit of Codeforces 87E (5e8): coordinates reach 2e9 again.
    const ll D = 500000000LL;
    vector<Point> q1 = {{-D, -D}, {D, -D}, {D, D}, {-D, D}};
    vector<Point> q2 = {{-D, 0}, {0, -D}, {D, 0}, {0, D}};
    vector<Point> four = minkowski_sum_convex(minkowski_sum_convex(q1, q2),
                                              minkowski_sum_convex(q1, q2));
    vector<Point> want_four;
    for (const Point &p : want_octagon) want_four.push_back({p.x, p.y});  // 2 * (square + diamond)
    if (show(four) != show(want_four)) {
        printf("FAIL four-way sum at 5e8\n  got  %s\n  want %s\n", show(four).c_str(),
               show(want_four).c_str());
        ++failures;
    }
}

int main() {
    fixed_cases();

    mt19937_64 rng(20261203);
    auto random_convex = [&](ll lo, ll hi, int kmax) {
        int k = 1 + static_cast<int>(rng() % static_cast<unsigned long long>(kmax));
        vector<Point> pts;
        for (int i = 0; i < k; ++i) {
            ll x = lo + static_cast<ll>(rng() % static_cast<unsigned long long>(hi - lo + 1));
            ll y = lo + static_cast<ll>(rng() % static_cast<unsigned long long>(hi - lo + 1));
            pts.push_back({x, y});
        }
        return hull_of(pts);
    };

    for (int it = 0; it < 30000 && failures == 0; ++it) {
        // small boxes so that degenerate shapes (points, segments, collinear vertices, equal
        // polygons, parallel edges in both inputs) happen often
        vector<Point> P = random_convex(-3, 3, 7);
        vector<Point> Q = random_convex(-3, 3, 7);
        check(P, Q, "random small");
    }
    for (int it = 0; it < 3000 && failures == 0; ++it) {
        vector<Point> P = random_convex(-40, 40, 10);
        vector<Point> Q = random_convex(-40, 40, 10);
        check(P, Q, "random wide");
    }
    // three-way sums, the shape of the motivating problem
    for (int it = 0; it < 2000 && failures == 0; ++it) {
        vector<Point> A = random_convex(-6, 6, 6);
        vector<Point> B = random_convex(-6, 6, 6);
        vector<Point> C = random_convex(-6, 6, 6);
        vector<Point> left = minkowski_sum_convex(minkowski_sum_convex(A, B), C);
        vector<Point> right = minkowski_sum_convex(A, minkowski_sum_convex(B, C));
        if (show(left) != show(right)) {
            printf("FAIL associativity\n  (A+B)+C %s\n  A+(B+C) %s\n", show(left).c_str(),
                   show(right).c_str());
            ++failures;
        }
        vector<Point> s;
        for (const Point &a : A)
            for (const Point &b : B)
                for (const Point &c : C) s.push_back(a + b + c);
        if (show(left) != show(hull_of(s))) {
            printf("FAIL three-way vs brute force\n  got  %s\n  want %s\n", show(left).c_str(),
                   show(hull_of(s)).c_str());
            ++failures;
        }
    }

    if (failures) {
        printf("minkowski-sum-convex: %lld failing cases\n", failures);
        return 1;
    }
    printf("minkowski-sum-convex: all cases OK\n");
    return 0;
}
