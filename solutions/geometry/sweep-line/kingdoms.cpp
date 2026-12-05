// Problem: KINGDOMS - VM 10 Bài 14 - KINGDOMS
// Judge: VNOJ
// Source URL: https://oj.vnoi.info/problem/kingdoms
// Legacy URL: https://vn.spoj.com/problems/KINGDOMS/ (offline)
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/sweep-line/kingdoms/
// Topic: geometry, sweep line
// Idea: sweep by x; active convex polygons form a laminar family of vertical
// intervals. Order active kingdoms by their lower boundary, take the predecessor
// below the query y, then climb parents until the upper boundary contains y.
// All comparisons are exact (__int128 fractions); see Frac below.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct Point {
    long long x, y;

    bool operator<(const Point& other) const {
        if (x != other.x) return x < other.x;
        return y < other.y;
    }

    bool operator==(const Point& other) const {
        return x == other.x && y == other.y;
    }
};

static __int128 cross(const Point& a, const Point& b, const Point& c) {
    return static_cast<__int128>(b.x - a.x) * (c.y - a.y) -
           static_cast<__int128>(b.y - a.y) * (c.x - a.x);
}

static vector<Point> build_chain(vector<Point> pts, bool upper) {
    sort(pts.begin(), pts.end());
    pts.erase(unique(pts.begin(), pts.end()), pts.end());

    vector<Point> hull;
    if (!upper) {
        for (const Point& p : pts) {
            while (hull.size() >= 2 &&
                   cross(hull[hull.size() - 2], hull.back(), p) <= 0) {
                hull.pop_back();
            }
            hull.push_back(p);
        }
    } else {
        for (int i = static_cast<int>(pts.size()) - 1; i >= 0; --i) {
            const Point& p = pts[i];
            while (hull.size() >= 2 &&
                   cross(hull[hull.size() - 2], hull.back(), p) <= 0) {
                hull.pop_back();
            }
            hull.push_back(p);
        }
        reverse(hull.begin(), hull.end());
    }
    return hull;
}

struct Polygon {
    vector<Point> lower;
    vector<Point> upper;
    long long min_x = 0;
    long long max_x = 0;
};

// Exact rational y-value of a chain at abscissa X2 / 2 (X2 is twice the sweep x, so the sweep can
// stand at x - 0.5, x or x + 0.5). num is up to ~1.2e19 and den up to 4e9, so cross products of two
// fractions stay below 5e28: __int128 is enough. Floating point is not: two distinct values at an
// integer x can differ by only 1 / dx ~ 5e-10 while y itself is ~1e9.
struct Frac {
    __int128 num;
    __int128 den;  // > 0
};

static bool frac_less(const Frac& a, const Frac& b) {
    return a.num * b.den < b.num * a.den;
}

static vector<Polygon> polygons;
static long long sweep_x2 = 0;  // twice the sweep-line abscissa

// Last segment whose left end is at or before X2 / 2 (chains are sorted by x).
static int segment_index(const vector<Point>& chain, long long x2) {
    int left = 0;
    int right = static_cast<int>(chain.size()) - 2;
    while (left < right) {
        int mid = (left + right + 1) >> 1;
        if (2 * chain[mid].x <= x2) {
            left = mid;
        } else {
            right = mid - 1;
        }
    }
    return left;
}

static Frac chain_value(const vector<Point>& chain, long long x2) {
    int idx = segment_index(chain, x2);
    const Point& a = chain[idx];
    const Point& b = chain[idx + 1];
    __int128 dx = b.x - a.x;  // > 0: the sweep never evaluates a chain at its vertical end
    return Frac{2 * static_cast<__int128>(a.y) * dx + static_cast<__int128>(b.y - a.y) * (x2 - 2 * a.x), 2 * dx};
}

static bool lower_less_than(int id, const Frac& y) {
    return frac_less(chain_value(polygons[id].lower, sweep_x2), y);
}

static bool upper_greater_than(int id, const Frac& y) {
    return frac_less(y, chain_value(polygons[id].upper, sweep_x2));
}

struct Event {
    long long x;
    int type;  // 0 = end, 1 = query, 2 = start
    int id;
    long long y;
    int extra;
};

struct Node {
    int id;
    unsigned priority;
    Node* left;
    Node* right;

    explicit Node(int id_, unsigned priority_)
        : id(id_), priority(priority_), left(nullptr), right(nullptr) {}
};

static unsigned rng_state = 712367821u;

static unsigned next_rand() {
    rng_state ^= rng_state << 13;
    rng_state ^= rng_state >> 17;
    rng_state ^= rng_state << 5;
    return rng_state;
}

static bool polygon_less(int lhs, int rhs) {
    if (lhs == rhs) return false;
    Frac yl = chain_value(polygons[lhs].lower, sweep_x2);
    Frac yr = chain_value(polygons[rhs].lower, sweep_x2);
    if (frac_less(yl, yr)) return true;
    if (frac_less(yr, yl)) return false;
    return lhs < rhs;
}

static void split(Node* root, int key_id, Node*& left, Node*& right) {
    if (root == nullptr) {
        left = right = nullptr;
        return;
    }
    if (polygon_less(root->id, key_id)) {
        split(root->right, key_id, root->right, right);
        left = root;
    } else {
        split(root->left, key_id, left, root->left);
        right = root;
    }
}

static Node* merge(Node* left, Node* right) {
    if (left == nullptr) return right;
    if (right == nullptr) return left;
    if (left->priority > right->priority) {
        left->right = merge(left->right, right);
        return left;
    }
    right->left = merge(left, right->left);
    return right;
}

static Node* insert(Node* root, Node* node) {
    if (root == nullptr) return node;
    if (node->priority > root->priority) {
        split(root, node->id, node->left, node->right);
        return node;
    }
    if (polygon_less(node->id, root->id)) {
        root->left = insert(root->left, node);
    } else {
        root->right = insert(root->right, node);
    }
    return root;
}

static Node* erase(Node* root, int id) {
    if (root == nullptr) return nullptr;
    if (root->id == id) {
        Node* result = merge(root->left, root->right);
        delete root;
        return result;
    }
    if (polygon_less(id, root->id)) {
        root->left = erase(root->left, id);
    } else {
        root->right = erase(root->right, id);
    }
    return root;
}

static int predecessor_by_value(Node* root, const Frac& y) {
    int result = 0;
    while (root != nullptr) {
        if (lower_less_than(root->id, y)) {
            result = root->id;
            root = root->right;
        } else {
            root = root->left;
        }
    }
    return result;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;

    polygons.assign(n + 1, Polygon());

    vector<Event> events;
    events.reserve(2 * n + q);

    for (int id = 1; id <= n; ++id) {
        int k;
        cin >> k;
        vector<Point> pts(k);
        for (int i = 0; i < k; ++i) cin >> pts[i].x >> pts[i].y;

        polygons[id].lower = build_chain(pts, false);
        polygons[id].upper = build_chain(pts, true);
        polygons[id].min_x = polygons[id].lower.front().x;
        polygons[id].max_x = polygons[id].lower.back().x;

        events.push_back({polygons[id].max_x, 0, id, 0, 0});
        events.push_back({polygons[id].min_x, 2, id, polygons[id].lower.front().y, 0});
    }

    vector<long long> qx(q), qy(q);
    for (int i = 0; i < q; ++i) {
        cin >> qx[i] >> qy[i];
        events.push_back({qx[i], 1, i, qy[i], 0});
    }

    sort(events.begin(), events.end(), [](const Event& a, const Event& b) {
        if (a.x != b.x) return a.x < b.x;
        if (a.type != b.type) return a.type < b.type;
        if (a.type == 2 && a.y != b.y) return a.y < b.y;
        return a.id < b.id;
    });

    const int LOG = 17;
    vector<int> parent(n + 1, 0);
    vector<vector<int> > up(LOG, vector<int>(n + 1, 0));
    vector<int> answer(q, 0);

    Node* active = nullptr;

    for (const Event& event : events) {
        if (event.type == 0) {
            sweep_x2 = 2 * event.x - 1;
            active = erase(active, event.id);
            continue;
        }

        if (event.type == 2) {
            sweep_x2 = 2 * event.x + 1;
            Frac probe = chain_value(polygons[event.id].lower, sweep_x2);
            int node = predecessor_by_value(active, probe);
            if (node != 0 && !upper_greater_than(node, probe)) {
                int cur = node;
                for (int j = LOG - 1; j >= 0; --j) {
                    int anc = up[j][cur];
                    if (anc != 0 && !upper_greater_than(anc, probe)) {
                        cur = anc;
                    }
                }
                node = parent[cur];
            }
            parent[event.id] = node;
            up[0][event.id] = parent[event.id];
            for (int j = 1; j < LOG; ++j) {
                up[j][event.id] = up[j - 1][up[j - 1][event.id]];
            }
            active = insert(active, new Node(event.id, next_rand()));
            continue;
        }

        sweep_x2 = 2 * event.x;
        Frac house{event.y, 1};
        int node = predecessor_by_value(active, house);
        if (node == 0) {
            answer[event.id] = 0;
            continue;
        }
        if (!upper_greater_than(node, house)) {
            int cur = node;
            for (int j = LOG - 1; j >= 0; --j) {
                int anc = up[j][cur];
                if (anc != 0 && !upper_greater_than(anc, house)) {
                    cur = anc;
                }
            }
            node = parent[cur];
        }
        answer[event.id] = node;
    }

    for (int i = 0; i < q; ++i) cout << answer[i] << '\n';
    return 0;
}
