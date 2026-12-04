// Problem: Land of the Rainbow Gold (APIO 2017, problem 1)
// Judge: oj.uz
// Source URL: https://oj.uz/problem/view/APIO17_rainbow
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/graph-modeling/rainbow/
// An R x C grid (rows 1..R, columns 1..C, up to 2e5 each); a serpent starts at (sr, sc) and makes M <= 1e5
// moves, turning every cell it visits into river. Each query asks for the number of connected regions of
// land cells inside a rectangle (side-adjacent cells, cells outside the rectangle ignored).
// Idea (Euler's formula, V - E + F = C + 1): land cells are vertices, side-adjacent land pairs are edges,
// drawn at the cell centers. Every bounded face is a 2 x 2 block of land, or a hole around river cells; the
// river is one 4-connected piece, so there is at most one hole, and there is one exactly when the river's
// bounding box lies strictly inside the rectangle. Hence
//   regions = V - E + (2 x 2 land blocks) + [river strictly inside].
// V, E and the 2 x 2 blocks are "all of them minus those that touch a river cell"; each "touching" count
// is a count of points in a rectangle (4 point sets of O(M) points), answered online by a persistent
// segment tree over columns, one version per row.
// Complexity: O((M + R) log C) to build, O(log C) per query; at most 19 * 9e5 tree nodes (about 150 MB measured).
//
// What you submit is init() and colour() (with #include "rainbow.h"); the main() below is the official
// sample grader's format: "R C M Q", "sr sc", the move string (an empty line when M = 0), then Q lines
// "ar ac br bc"; it prints one answer per line.

#include <algorithm>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

using namespace std;

struct Node {
    int l, r, cnt;
};
static vector<Node> pool(1, Node{0, 0, 0});  // node 0 = the empty tree
static int COLS;

static int insert(int prev, int lo, int hi, int pos) {
    int cur = pool.size();
    pool.push_back(pool[prev]);
    pool[cur].cnt++;
    if (lo < hi) {
        int mid = (lo + hi) / 2;
        if (pos <= mid) {
            int child = insert(pool[prev].l, lo, mid, pos);
            pool[cur].l = child;
        } else {
            int child = insert(pool[prev].r, mid + 1, hi, pos);
            pool[cur].r = child;
        }
    }
    return cur;
}

static int count(int node, int lo, int hi, int a, int b) {  // points with column in [a, b]
    if (!node || b < lo || hi < a) return 0;
    if (a <= lo && hi <= b) return pool[node].cnt;
    int mid = (lo + hi) / 2;
    return count(pool[node].l, lo, mid, a, b) + count(pool[node].r, mid + 1, hi, a, b);
}

struct PointSet {  // static points (row, column), rectangle counts online
    vector<int> root;  // root[r] = tree of the points with row <= r
    void build(vector<pair<int, int>> pts, int rows) {
        sort(pts.begin(), pts.end());
        pts.erase(unique(pts.begin(), pts.end()), pts.end());
        root.assign(rows + 1, 0);
        size_t i = 0;
        for (int r = 1; r <= rows; ++r) {
            root[r] = root[r - 1];
            for (; i < pts.size() && pts[i].first == r; ++i) root[r] = insert(root[r], 1, COLS, pts[i].second);
        }
    }
    long long query(int r1, int c1, int r2, int c2) const {
        if (r1 > r2 || c1 > c2) return 0;
        return count(root[r2], 1, COLS, c1, c2) - count(root[r1 - 1], 1, COLS, c1, c2);
    }
};

static PointSet riverCells, hPairs, vPairs, blocks;
static int minR, maxR, minC, maxC;

void init(int R, int C, int sr, int sc, int M, char *S) {
    COLS = C;
    vector<pair<int, int>> cells = {{sr, sc}};
    for (int i = 0; i < M; ++i) {
        if (S[i] == 'N') --sr;
        else if (S[i] == 'S') ++sr;
        else if (S[i] == 'E') ++sc;
        else --sc;
        cells.push_back({sr, sc});
    }
    minR = R + 1, maxR = 0, minC = C + 1, maxC = 0;
    vector<pair<int, int>> h, v, b;  // a pair or block is stored at its top-left cell; build() removes repeats
    for (auto [r, c] : cells) {
        minR = min(minR, r), maxR = max(maxR, r), minC = min(minC, c), maxC = max(maxC, c);
        h.push_back({r, c});
        if (c > 1) h.push_back({r, c - 1});  // pairs (r, c)-(r, c+1) and (r, c-1)-(r, c)
        v.push_back({r, c});
        if (r > 1) v.push_back({r - 1, c});  // pairs (r, c)-(r+1, c) and (r-1, c)-(r, c)
        for (int dr = 0; dr <= 1; ++dr)
            for (int dc = 0; dc <= 1; ++dc)
                if (r - dr >= 1 && c - dc >= 1) b.push_back({r - dr, c - dc});  // the 4 blocks holding (r, c)
    }
    pool.reserve(1 + 19 * (cells.size() + h.size() + v.size() + b.size()));
    riverCells.build(cells, R);
    hPairs.build(h, R);
    vPairs.build(v, R);
    blocks.build(b, R);
}

int colour(int ar, int ac, int br, int bc) {
    long long rows = br - ar + 1, cols = bc - ac + 1;
    long long V = rows * cols - riverCells.query(ar, ac, br, bc);
    long long E = rows * (cols - 1) - hPairs.query(ar, ac, br, bc - 1)     // horizontal land pairs
                  + (rows - 1) * cols - vPairs.query(ar, ac, br - 1, bc);  // vertical land pairs
    long long F = (rows - 1) * (cols - 1) - blocks.query(ar, ac, br - 1, bc - 1);
    if (ar < minR && maxR < br && ac < minC && maxC < bc) ++F;  // the hole around the whole river
    return (int)(V - E + F);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int R, C, M, Q, sr, sc;
    cin >> R >> C >> M >> Q >> sr >> sc;
    string S;
    if (M > 0) cin >> S;
    init(R, C, sr, sc, M, S.data());
    while (Q--) {
        int ar, ac, br, bc;
        cin >> ar >> ac >> br >> bc;
        cout << colour(ar, ac, br, bc) << '\n';
    }
    return 0;
}
