// Test generator for VOI 2022 Bài 6 (Building a Matrix): one line "m n" with 1 <= m, n <= 10^9.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  by seed % 3: m, n random in [1, 40]; m = 1 and n random in [1, 1500]; m random in [1, 1500] and n = 1
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    by seed % 5: 10^9 10^9; 1 10^9; both random in [10^8, 10^9]; 999999937 999999929 (two primes);
//          10^9 1
// Edge cases (all small enough for the brute force):
//   1. 1 1   2. 1 2   3. 2 1   4. 1 3 and 5. 3 3 (the statement samples)   6. 2 2   7. 1 4 (the first composite)
//   8. 4 4   9. 1 25 (5^2)   10. 30 30   11. 31 37 (primes)   12. 1 130, 13. 1 131 (131 is the 32nd prime: g needs
//   bit 5), 14. 1 719 (the 128th prime), 15. 1 720   16. 1000 1, 17. 1 1000   18. 64 64   19. 120 121 (11^2)
//   20. 53 54 (53 is the 16th prime)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    if (mode == "edge") {
        const long long edge[][2] = {{1, 1},    {1, 2},    {2, 1},    {1, 3},   {3, 3},   {2, 2},  {1, 4},
                                     {4, 4},    {1, 25},   {30, 30},  {31, 37}, {1, 130}, {1, 131}, {1, 719},
                                     {1, 720},  {1000, 1}, {1, 1000}, {64, 64}, {120, 121}, {53, 54}};
        const unsigned long long cnt = sizeof(edge) / sizeof(edge[0]);
        if (seed < 1 || seed > cnt) return 3;
        printf("%lld %lld\n", edge[seed - 1][0], edge[seed - 1][1]);
        return 0;
    }
    if (mode == "max") {
        const long long LIM = 1000000000LL;
        long long m, n;
        switch (seed % 5) {
            case 0: m = LIM, n = LIM; break;
            case 1: m = 1, n = LIM; break;
            case 2:
                m = 100000000LL + (long long)(rng() % 900000001ULL);
                n = 100000000LL + (long long)(rng() % 900000001ULL);
                break;
            case 3: m = 999999937LL, n = 999999929LL; break;
            default: m = LIM, n = 1; break;
        }
        printf("%lld %lld\n", m, n);
        return 0;
    }
    long long m, n;
    switch (seed % 3) {
        case 0: m = 1 + (long long)(rng() % 40), n = 1 + (long long)(rng() % 40); break;
        case 1: m = 1, n = 1 + (long long)(rng() % 1500); break;
        default: m = 1 + (long long)(rng() % 1500), n = 1; break;
    }
    printf("%lld %lld\n", m, n);
    return 0;
}
