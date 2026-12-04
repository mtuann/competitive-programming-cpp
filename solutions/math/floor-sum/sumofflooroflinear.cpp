// Library Checker Sum of Floor of Linear (also AtCoder Practice2 C Floor Sum):
// T cases N M A B, print sum_{i=0}^{N-1} floor((A*i + B) / M); 1 <= T <= 10^5, 1 <= N, M <= 10^9, 0 <= A, B < M.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/floor-sum/
// The loop is floor_sum_unsigned of templates/math/floor-sum.cpp.
#include <cstdio>
#include <utility>
using namespace std;
using ull = unsigned long long;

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

int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        ull n, m, a, b;
        scanf("%llu %llu %llu %llu", &n, &m, &a, &b);
        printf("%llu\n", floor_sum_unsigned(n, m, a, b));
    }
    return 0;
}
