// Problem: Parallel Prefix Sum Benchmark (exclusive scan through Blelloch's up-sweep / down-sweep)
// Judge: Repo benchmark
// Source URL: https://www.cs.cmu.edu/afs/cs/academic/class/15451-s14/www/LectureNotes/PrefixSumBlelloch.pdf
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/parallel-algorithms/parallelprefixsum/
//
// Input: n (1 <= n <= 2e5), then a[0..n-1] with |a[i]| <= 1e9. Output: the exclusive scan
// out[i] = a[0] + ... + a[i-1] (out[0] = 0) on one line. Sums reach 2e14 in absolute value: long long.
// The function is blelloch_exclusive_scan of templates/advanced/blelloch-exclusive-scan.cpp.
#include <cstdio>
#include <vector>
using namespace std;

template <class T, class Op> vector<T> blelloch_exclusive_scan(const vector<T>& a, Op op, T id) {
    const size_t n = a.size();
    if (n == 0) return {};
    size_t m = 1;
    while (m < n) m <<= 1;
    vector<T> t(m, id);
    for (size_t i = 0; i < n; ++i) t[i] = a[i];
    for (size_t s = 1; s < m; s <<= 1)  // up-sweep
        for (size_t i = 0; i < m; i += 2 * s) t[i + 2 * s - 1] = op(t[i + s - 1], t[i + 2 * s - 1]);
    t[m - 1] = id;  // root reset
    for (size_t s = m >> 1; s > 0; s >>= 1)  // down-sweep
        for (size_t i = 0; i < m; i += 2 * s) {
            const size_t l = i + s - 1, r = i + 2 * s - 1;
            T left_sum = t[l];
            t[l] = t[r];
            t[r] = op(t[r], left_sum);
        }
    t.resize(n);
    return t;
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> a(n);
    for (auto& x : a) scanf("%lld", &x);
    vector<long long> out = blelloch_exclusive_scan(a, [](long long x, long long y) { return x + y; }, 0LL);
    for (int i = 0; i < n; ++i) printf("%lld%c", out[i], i + 1 < n ? ' ' : '\n');
    return 0;
}
