// Test generator for Codeforces 713C - Sonya and Problem Without a Legend (1 <= n <= 3000, 1 <= a_i <= 10^9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then a_1..a_n on one line.
//   small  n <= 8, a_i <= 12
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 3000; shape by seed % 3: random over [1, 10^9], decreasing from 10^9 (every element cuts),
//          all equal to 10^9 (the shift by i matters everywhere)
// Edge cases:
//   1. official sample 1 (answer 9)
//   2. official sample 2 (answer 12)
//   3. n = 1 (answer 0)
//   4. already strictly increasing 1 2 3 4 5 (answer 0)
//   5. all equal 7 7 7 7 7 (answer 6: non-decreasing is not enough)
//   6. 1 1 (the result may go to 0 or below: answer 1)
//   7. n = 3000, a_i = 10^9 - i (every element cuts the heap; answer 4500000)
//   8. zigzag 1 10 1 10 1 10 1 10
//   9. 10^9 three times then 1 three times (answer 3000000006, above 32 bits)
//  10. n = 3000, a_i = i (answer 0)
//  11. n = 40 random in [1, 5] (many ties)
//  12. 5 1 (two elements, reverse: answer 5)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    const long long E9 = 1000000000;
    vector<long long> a;
    if (mode == "edge") {
        switch (seed) {
            case 1: a = {2, 1, 5, 11, 5, 9, 11}; break;
            case 2: a = {5, 4, 3, 2, 1}; break;
            case 3: a = {1}; break;
            case 4: a = {1, 2, 3, 4, 5}; break;
            case 5: a = {7, 7, 7, 7, 7}; break;
            case 6: a = {1, 1}; break;
            case 7: for (int i = 1; i <= 3000; ++i) a.push_back(E9 - i); break;
            case 8: a = {1, 10, 1, 10, 1, 10, 1, 10}; break;
            case 9: a = {E9, E9, E9, 1, 1, 1}; break;
            case 10: for (int i = 1; i <= 3000; ++i) a.push_back(i); break;
            case 11: for (int i = 0; i < 40; ++i) a.push_back(rnd(1, 5)); break;
            case 12: a = {5, 1}; break;
            default: return 3;
        }
    } else if (mode == "max") {
        int shape = (int)(seed % 3);
        for (int i = 0; i < 3000; ++i) a.push_back(shape == 0 ? rnd(1, E9) : shape == 1 ? E9 - i : E9);
    } else {
        int n = (int)rnd(1, 8);
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, 12));
    }
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 == a.size() ? '\n' : ' ');
    return 0;
}
