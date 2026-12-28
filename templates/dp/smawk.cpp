// Template: row minima of a totally monotone matrix (Monge arrays): divide and conquer and SMAWK
// Signal: for every row i of an implicit H x W matrix you need the column of its minimum, and the
// minima move right (or stay) as i grows: Monge costs, D&C DP layers, min-plus convolution with a
// convex sequence, (min,+) products of Monge matrices.
// Assumes: rows 0..H-1 and columns 0..W-1 (0-based, H, W >= 1); the matrix is given by
// select(i, j, k) for j < k = "in row i, column k is strictly better than column j", and the
// matrix is totally monotone: once select(i, j, k) is true it stays true for every row below i.
// Every function returns, for each row, its LEFTMOST minimum column.
// Exposes: monotone_minima(H, W, select)  O(H + W log H)  (divide and conquer, short)
//          smawk(H, W, select)            O(H + W)        (REDUCE + odd rows + interpolation)
//          by_value(A)                    select from a value function A(i, j)
//          min_plus_convex_arbitrary(a, b) c[k] = min_{i+j=k} a[i] + b[j], a convex, O(n + m)
// Complexity: smawk O(H + W) calls of select, monotone_minima O(H + W log H).
// Main trap: a matrix that is not totally monotone (do the 2 x 2 Monge test first), ties broken in two ways, infinite entries.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/monge-smawk/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/monge-smawk/minplusconvolutionconvexarbitrary/

#include <iostream>
#include <vector>

using namespace std;

// Divide and conquer: the middle row scans [lo, hi]; rows above search [lo, best], rows below [best, hi].
template <class Select>
vector<int> monotone_minima(int H, int W, Select select) {
    vector<int> pos(H);
    auto rec = [&](auto&& self, int top, int bot, int lo, int hi) -> void {  // rows [top, bot)
        if (top >= bot) return;
        int mid = (top + bot) / 2, best = lo;
        for (int c = lo + 1; c <= hi; ++c)
            if (select(mid, best, c)) best = c;
        pos[mid] = best;
        self(self, top, mid, lo, best);
        self(self, mid + 1, bot, best, hi);
    };
    rec(rec, 0, H, 0, W - 1);
    return pos;
}

// SMAWK (Aggarwal, Klawe, Moran, Shor, Wilber 1987).
template <class Select>
vector<int> smawk(int H, int W, Select select) {
    auto rec = [&](auto&& self, const vector<int>& rows, const vector<int>& cols) -> vector<int> {
        int n = rows.size();
        if (n == 0) return {};
        vector<int> st;                                       // REDUCE: keep at most n columns
        for (int c : cols) {
            while (!st.empty() && select(rows[st.size() - 1], st.back(), c)) st.pop_back();
            if ((int)st.size() < n) st.push_back(c);
        }
        vector<int> odd;                                      // recurse on rows 1, 3, 5, ...
        for (int i = 1; i < n; i += 2) odd.push_back(rows[i]);
        vector<int> sub = self(self, odd, st);
        vector<int> ans(n);
        for (int i = 0; i < (int)sub.size(); ++i) ans[2 * i + 1] = sub[i];
        for (int i = 0, j = 0; i < n; i += 2) {               // even rows: between the odd answers
            int last = i + 1 < n ? ans[i + 1] : st.back();
            ans[i] = st[j];
            while (st[j] != last) {
                ++j;
                if (select(rows[i], ans[i], st[j])) ans[i] = st[j];
            }
        }
        return ans;
    };
    vector<int> rows(H), cols(W);
    for (int i = 0; i < H; ++i) rows[i] = i;
    for (int j = 0; j < W; ++j) cols[j] = j;
    return rec(rec, rows, cols);
}

// select for a matrix given by values: k beats j when A(i, k) < A(i, j) (leftmost minimum).
template <class Value>
auto by_value(Value A) {
    return [A](int i, int j, int k) { return A(i, k) < A(i, j); };
}

// c[k] = min over i + j = k of a[i] + b[j], a convex (a[i+1] - a[i] non-decreasing), b arbitrary.
// Matrix: row k = 0..n+m-2, column j = 0..m-1, entry b[j] + a[k - j], infinite unless 0 <= k - j < n.
vector<long long> min_plus_convex_arbitrary(const vector<long long>& a, const vector<long long>& b) {
    int n = a.size(), m = b.size();
    auto select = [&](int k, int j, int l) {                  // j < l
        if (l > k) return false;                              // column l is right of the band
        if (k - j >= n) return true;                          // column j is left of the band
        return b[j] + a[k - j] > b[l] + a[k - l];
    };
    vector<int> arg = smawk(n + m - 1, m, select);
    vector<long long> c(n + m - 1);
    for (int k = 0; k < n + m - 1; ++k) c[k] = b[arg[k]] + a[k - arg[k]];
    return c;
}

int main() {
    // Library Checker sample: a = 3 1 0 3 (convex), b = 5 1 3 3 2 -> 8 4 2 1 3 3 2 5
    vector<long long> a = {3, 1, 0, 3}, b = {5, 1, 3, 3, 2};
    for (long long x : min_plus_convex_arbitrary(a, b)) cout << x << ' ';
    cout << '\n';
    // Row minima of the Monge matrix (i - j)^2 + j: leftmost minima 0 0 1 2 3
    auto A = [](int i, int j) { return (long long)(i - j) * (i - j) + j; };
    for (int p : smawk(5, 5, by_value(A))) cout << p << ' ';
    cout << '\n';
    return 0;
}
