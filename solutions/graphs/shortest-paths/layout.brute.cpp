// Brute force for Layout (Luogu P4878, small N and D): try every placement 0 = x_1 <= x_2 <= ... <= x_N <= L with
// L = (N - 1) * maxD + 1, where maxD is the largest D in the input.
// Why the box is enough (all D are integers):
//   - if the answer is finite, it is at most the weight of a simple path 1 -> N, so at most (N - 1) * maxD < L, and an
//     optimal placement with x_1 = 0 has every x_i in [0, x_N] because the cows stand in order;
//   - if the answer is unbounded, then a placement with x_N = L exists inside the box (take one feasible placement
//     with spread at most (N - 1) * maxD and push the cows that cow 1 cannot "pull" to the right);
//   - so: no placement -> -1, best x_N = L -> -2, otherwise best x_N.
#include <algorithm>
#include <functional>
#include <iostream>
#include <tuple>
#include <vector>
using namespace std;

int main() {
    int n, ml, md;
    cin >> n >> ml >> md;
    vector<tuple<int, int, int>> like(ml), dislike(md);
    int maxd = 0;
    for (auto &[a, b, d] : like) cin >> a >> b >> d, maxd = max(maxd, d);
    for (auto &[a, b, d] : dislike) cin >> a >> b >> d, maxd = max(maxd, d);
    const int L = (n - 1) * maxd + 1;
    vector<int> x(n + 1, 0);
    int best = -1;
    function<void(int)> go = [&](int i) {
        if (i > n) {
            for (auto [a, b, d] : like)
                if (x[b] - x[a] > d) return;
            for (auto [a, b, d] : dislike)
                if (x[b] - x[a] < d) return;
            best = max(best, x[n]);
            return;
        }
        for (int p = x[i - 1]; p <= L; ++p) x[i] = p, go(i + 1);
    };
    x[1] = 0;
    go(2);
    if (best < 0) cout << -1 << '\n';
    else if (best == L) cout << -2 << '\n';
    else cout << best << '\n';
    return 0;
}
