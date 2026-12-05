// Brute force for CSES 1728 Inversion Probability: enumerate all r_1 * ... * r_n equally likely arrays,
// add up their inversions exactly (integers), and print S / T rounded to 6 decimals half to even with
// integer arithmetic. Only for tiny inputs (the product of the r_i at most about 10^6).
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> r(n);
    for (auto &v : r) scanf("%lld", &v);
    long long total = 1;
    for (long long v : r) total *= v;
    vector<long long> x(n, 1);
    long long inversions = 0;
    for (long long t = 0; t < total; ++t) {
        for (int a = 0; a < n; ++a)
            for (int b = a + 1; b < n; ++b) inversions += x[a] > x[b];
        for (int i = n - 1; i >= 0; --i) {   // next array, like an odometer
            if (x[i] < r[i]) { ++x[i]; break; }
            x[i] = 1;
        }
    }
    // inversions / total, rounded to 6 decimals, ties to even.
    long long scaled = inversions * 1000000;   // inversions <= 15 * total <= 3 * 10^5 on brute inputs
    long long q = scaled / total, rem = scaled % total;
    if (2 * rem > total || (2 * rem == total && q % 2 == 1)) ++q;
    printf("%lld.%06lld\n", q / 1000000, q % 1000000);
    return 0;
}
