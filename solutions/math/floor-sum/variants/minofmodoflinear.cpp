// Library Checker Min of Mod of Linear: T cases N M A B, print min_{0 <= x < N} (A*x + B) mod M;
// 1 <= T <= 10^5, 1 <= N, M <= 10^9, 0 <= A, B < M; 10 s.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/floor-sum/ (Going Deeper)
// Route: binary search on the answer v. count(c) = #{x < N : (A x + B) mod M < c} is two floor sums,
// because [r < c] = floor(y / M) - floor((y + M - c) / M) + 1 for y = A x + B, r = y mod M.
// The answer is the least v with count(v + 1) > 0. O(log^2 M) per case (about 5 s for 10^5 cases).
// The direct O(log M) recursion over runs is the main file ../minofmodoflinear.cpp.
#include <cstdio>
#include <utility>
using namespace std;
typedef unsigned long long ull;

// sum_{i=0}^{n-1} floor((a*i + b) / m) modulo 2^64, for a, b >= 0 (templates/math/floor-sum.cpp).
ull floor_sum_unsigned(ull n, ull m, ull a, ull b) {
    ull ans = 0;
    while (true) {
        if (a >= m) {
            ans += n * (n - 1) / 2 * (a / m);
            a %= m;
        }
        if (b >= m) {
            ans += n * (b / m);
            b %= m;
        }
        ull y_max = a * n + b;
        if (y_max < m) break;
        n = y_max / m;
        b = y_max % m;
        swap(m, a);
    }
    return ans;
}

// #{ x in [0, n) : (a*x + b) mod m < c }, 0 <= a, b < m, 0 <= c <= m.
ull count_below(ull n, ull m, ull a, ull b, ull c) {
    return n + floor_sum_unsigned(n, m, a, b) - floor_sum_unsigned(n, m, a, b + (m - c));
}

int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        long long n, m, a, b;
        scanf("%lld %lld %lld %lld", &n, &m, &a, &b);
        long long lo = -1, hi = m - 1;  // no residue is <= lo; some residue is <= hi
        while (hi - lo > 1) {
            long long mid = lo + (hi - lo) / 2;
            if (count_below(n, m, a, b, mid + 1) > 0) hi = mid;
            else lo = mid;
        }
        printf("%lld\n", hi);
    }
    return 0;
}
