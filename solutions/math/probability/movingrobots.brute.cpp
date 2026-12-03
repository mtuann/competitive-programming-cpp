// Brute force for CSES 1726 Moving Robots: for each robot, enumerate every walk of k steps (each step picks one
// of the 2..4 neighbours with probability 1 / degree) and add the walk's probability to its end cell; then
// P(cell empty) = product over robots of (1 - p_r(cell)), summed over the cells. At most 4^k walks per robot,
// fine for k <= 6.
#include <functional>
#include <iomanip>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int k;
    cin >> k;
    auto nbrs = [](int c) {
        vector<int> out;
        int r = c / 8, col = c % 8;
        if (r > 0) out.push_back(c - 8);
        if (r < 7) out.push_back(c + 8);
        if (col > 0) out.push_back(c - 1);
        if (col < 7) out.push_back(c + 1);
        return out;
    };
    vector<long double> empty(64, 1.0L);
    for (int start = 0; start < 64; ++start) {
        vector<long double> end(64, 0.0L);
        function<void(int, int, long double)> walk = [&](int c, int left, long double prob) {
            if (left == 0) {
                end[c] += prob;
                return;
            }
            vector<int> nb = nbrs(c);
            for (int v : nb) walk(v, left - 1, prob / nb.size());
        };
        walk(start, k, 1.0L);
        for (int c = 0; c < 64; ++c) empty[c] *= 1 - end[c];
    }
    long double ans = 0;
    for (long double e : empty) ans += e;
    cout << fixed << setprecision(6) << ans << '\n';
    return 0;
}
