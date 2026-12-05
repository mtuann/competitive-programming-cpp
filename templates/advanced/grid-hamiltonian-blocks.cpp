// Template: Hamiltonian cycles on grids, (1) the rook grid with its parity obstacle, (2) built from small blocks
// Signal: "visit every cell exactly once and return", "print a tour of the board", a grid side that is a multiple of
//         a small number (5, 4, 2): solve one block by search, chain the blocks along a cycle of blocks.
// Assumes: 0-based cells (r, c); a tour is the list of cells in visiting order (the cycle closes last -> first).
// Exposes: vector<pair<int,int>> rook_cycle(n, m);          // empty when none exists (n*m odd, or a side is 1)
//          vector<pair<int,int>> block_cycle(T);            // cycle through the T x T blocks, king steps, T >= 2
//          vector<pair<int,int>> camel_tour(N);             // EJOI 2017 Camel, N % 5 == 0; empty if none found
//          bool is_tour(cells, n, m, moves);                // checker: every cell once, legal steps, closes
// Complexity: rook_cycle and block_cycle O(nm); camel_tour O(N^2) plus a one-time search over 5 x 5 blocks
//             (memoized by entry cell, direction and target; at most 25 * 9 * 25 searches of at most 20000 nodes;
//             a search that runs out of budget counts as "not found", so NO would not be a proof: the test shows
//             that every N = 5..1000 gets a tour).
// Main trap: on a bipartite move graph (rook, knight) a closed tour needs an even number of cells; a tour that only
//            needs to visit the cells (a path) has no such obstacle. The camel graph is not bipartite.
// Demo input: N (EJOI 2017 Camel). Demo output: the N x N board of visiting times, 1 in the top-left corner,
//             or NO.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/constructive/#hamiltonian-cycles-from-blocks
//   Problem: https://ejoi.eu/Problems/DownloadTaskFile/1071

#include <algorithm>
#include <array>
#include <cstdio>
#include <utility>
#include <vector>

using namespace std;
using Cell = pair<int, int>;

const vector<Cell> ROOK = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
const vector<Cell> CAMEL = {{3, 0}, {-3, 0}, {0, 3}, {0, -3}, {2, 2}, {2, -2}, {-2, 2}, {-2, -2}};

bool is_tour(const vector<Cell> &tour, int n, int m, const vector<Cell> &moves) {
    if ((long long)tour.size() != (long long)n * m || tour.size() < 3) return false;
    vector<char> seen((size_t)n * m, 0);
    for (auto [r, c] : tour) {
        if (r < 0 || r >= n || c < 0 || c >= m || seen[(size_t)r * m + c]) return false;
        seen[(size_t)r * m + c] = 1;
    }
    for (size_t i = 0; i < tour.size(); ++i) {
        Cell a = tour[i], b = tour[(i + 1) % tour.size()];
        Cell d = {b.first - a.first, b.second - a.second};
        if (find(moves.begin(), moves.end(), d) == moves.end()) return false;
    }
    return true;
}

// Rook grid: a cycle needs n, m >= 2 and n * m even (two-coloring); then row 0 left to right, a snake over
// columns 1..m-1 in rows 1..n-1 (n even, so it ends at (n-1, 1)), and column 0 back up.
vector<Cell> rook_cycle(int n, int m) {
    if (n < 2 || m < 2 || (n * m) % 2 == 1) return {};
    bool flip = n % 2 == 1;  // then m is even: build on the transpose
    if (flip) swap(n, m);
    vector<Cell> t;
    for (int c = 0; c < m; ++c) t.push_back({0, c});
    for (int r = 1; r < n; ++r)
        for (int k = 1; k < m; ++k) t.push_back({r, r % 2 == 1 ? m - k : k});
    for (int r = n - 1; r >= 1; --r) t.push_back({r, 0});
    if (flip)
        for (auto &[r, c] : t) swap(r, c);
    return t;
}

// Cycle through the T x T blocks where consecutive blocks share a side or a corner. T even: the rook cycle.
// T odd (T x T is odd, no rook cycle): row 0 and rows 1..T-3 snake over columns 1..T-1 (an odd number of rows,
// ending at (T-3, T-1)); rows T-2, T-1 zigzag column by column to column 1, ending at (T-2, 1); one diagonal step
// to (T-1, 0); column 0 back up to (0, 0).
vector<Cell> block_cycle(int T) {
    if (T < 2) return {};
    if (T % 2 == 0) return rook_cycle(T, T);
    vector<Cell> t;
    for (int r = 0; r <= T - 3; ++r)
        for (int k = 1; k < T; ++k) t.push_back({r, r % 2 == 0 ? k : T - k});
    for (int c = T - 1; c >= 1; --c) {
        bool down = (T - 1 - c) % 2 == 0;
        t.push_back({down ? T - 2 : T - 1, c});
        t.push_back({down ? T - 1 : T - 2, c});
    }
    for (int r = T - 1; r >= 0; --r) t.push_back({r, 0});
    return t;
}

// ---- Camel: 5 x 5 blocks -------------------------------------------------------------------------------------
// path(e, d, q): a Hamiltonian path of one 5 x 5 block that starts at local cell e and ends at a cell x with a
// camel move to local cell q of the block at offset d (d = (0, 0): q in the same block, used for N = 5).
const int B = 5;

struct BlockSearch {
    array<char, 25> used{};
    vector<int> path;
    long long budget = 0;
    vector<char> goal;  // goal[x] = 1 if the path may end at x

    int deg(int v) {
        int k = 0;
        for (auto [dr, dc] : CAMEL) {
            int r = v / B + dr, c = v % B + dc;
            if (r >= 0 && r < B && c >= 0 && c < B && !used[r * B + c]) ++k;
        }
        return k;
    }
    bool dfs(int v) {
        if (--budget < 0) return false;
        if ((int)path.size() == 25) return goal[v];
        vector<pair<int, int>> nxt;  // Warnsdorff: try the neighbor with the fewest onward moves first
        for (auto [dr, dc] : CAMEL) {
            int r = v / B + dr, c = v % B + dc;
            if (r >= 0 && r < B && c >= 0 && c < B && !used[r * B + c]) nxt.push_back({deg(r * B + c), r * B + c});
        }
        sort(nxt.begin(), nxt.end());
        for (auto [dg, u] : nxt) {
            used[u] = 1, path.push_back(u);
            if (dfs(u)) return true;
            used[u] = 0, path.pop_back();
        }
        return false;
    }
};

vector<int> block_memo[25][9][25];  // (e, direction, q) -> path, empty if none was found
char block_done[25][9][25];

const vector<int> &block_path(int e, int dr, int dc, int q) {
    int dir = (dr + 1) * 3 + (dc + 1);
    if (block_done[e][dir][q]) return block_memo[e][dir][q];
    block_done[e][dir][q] = 1;
    BlockSearch s;
    s.goal.assign(25, 0);
    for (int x = 0; x < 25; ++x)
        for (auto [mr, mc] : CAMEL)
            if (x / B + mr == dr * B + q / B && x % B + mc == dc * B + q % B && x != q) s.goal[x] = 1;
    vector<int> res;
    if (count(s.goal.begin(), s.goal.end(), 1) > 0) {
        s.budget = 20000;
        s.used[e] = 1, s.path = {e};
        if (s.dfs(e)) res = s.path;
    }
    return block_memo[e][dir][q] = res;
}

vector<Cell> camel_tour(int N) {
    if (N % B != 0 || N < B) return {};
    int T = N / B;
    vector<Cell> blocks = T == 1 ? vector<Cell>{{0, 0}} : block_cycle(T);
    int K = (int)blocks.size();
    // entry e_0 of block 0 is tried in turn; DP over the block cycle on the entry cell (25 states per block)
    for (int e0 = 0; e0 < 25; ++e0) {
        vector<vector<int>> from(K + 1, vector<int>(25, -1));  // from[i][e] = entry of block i-1 that led here
        vector<char> cur(25, 0);
        cur[e0] = 1;
        for (int i = 0; i < K; ++i) {
            Cell b = blocks[i], nb = blocks[(i + 1) % K];
            int dr = nb.first - b.first, dc = nb.second - b.second;
            vector<char> nxt(25, 0);
            for (int e = 0; e < 25; ++e) {
                if (!cur[e]) continue;
                for (int q = 0; q < 25; ++q) {
                    if (i + 1 == K && q != e0) continue;  // the last block must jump back to e_0
                    if (nxt[q] || block_path(e, dr, dc, q).empty()) continue;
                    nxt[q] = 1, from[i + 1][q] = e;
                }
            }
            cur = nxt;
        }
        if (!cur[e0]) continue;
        vector<int> entry(K + 1);
        entry[K] = e0;
        for (int i = K; i >= 1; --i) entry[i - 1] = from[i][entry[i]];
        vector<Cell> tour;
        for (int i = 0; i < K; ++i) {
            Cell b = blocks[i], nb = blocks[(i + 1) % K];
            int q = i + 1 == K ? e0 : entry[i + 1];
            for (int v : block_path(entry[i], nb.first - b.first, nb.second - b.second, q))
                tour.push_back({b.first * B + v / B, b.second * B + v % B});
        }
        rotate(tour.begin(), find(tour.begin(), tour.end(), Cell{0, 0}), tour.end());  // start at the corner
        return tour;
    }
    return {};
}

int main() {
    int N;
    if (scanf("%d", &N) != 1) return 0;
    vector<Cell> tour = camel_tour(N);
    if (tour.empty()) {
        puts("NO");
        return 0;
    }
    vector<int> at((size_t)N * N);
    for (size_t i = 0; i < tour.size(); ++i) at[(size_t)tour[i].first * N + tour[i].second] = (int)i + 1;
    for (int r = 0; r < N; ++r) {
        for (int c = 0; c < N; ++c) printf("%d%c", at[(size_t)r * N + c], c + 1 == N ? '\n' : ' ');
    }
    return 0;
}
