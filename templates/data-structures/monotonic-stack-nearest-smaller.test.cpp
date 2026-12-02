// Stress test: nearest_smaller_left vs a backward scan on random arrays (many equal values).
#define main template_demo_main
#include "monotonic-stack-nearest-smaller.cpp"
#undef main

#include <cassert>
#include <random>

vector<int> brute(const vector<long long> &a) {
    vector<int> res(a.size(), 0);  // a[1..n]; 0 = none
    for (int i = 1; i < (int)a.size(); ++i)
        for (int j = i - 1; j >= 1; --j)
            if (a[j] < a[i]) {
                res[i] = j;
                break;
            }
    return res;
}

int main() {
    // Edge cases: empty array, n = 1, equal values (strictly smaller only).
    assert(nearest_smaller_left(vector<int>{0}) == vector<int>({0}));
    assert(nearest_smaller_left(vector<int>{0, 5}) == vector<int>({0, 0}));
    assert(nearest_smaller_left(vector<int>{0, 4, 4, 4}) == vector<int>({0, 0, 0, 0}));
    // a[0] is never read: a huge or tiny a[0] changes nothing.
    assert(nearest_smaller_left(vector<int>{-100, 3, 1}) == vector<int>({0, 0, 0}));
    // The worked example on the topic page (1-based positions, printed as they are).
    assert(nearest_smaller_left(vector<int>{0, 2, 5, 1, 4, 8, 3, 2, 5}) == vector<int>({0, 0, 1, 0, 3, 4, 3, 3, 7}));
    mt19937 rng(20261202);
    for (int round = 0; round < 2000; ++round) {
        int n = rng() % 25;
        long long span = (round % 3 == 0) ? 3 : (round % 3 == 1) ? 50 : 2000000000LL;
        vector<long long> a(n + 1, 0);  // a[1..n]
        for (int i = 1; i <= n; ++i) a[i] = (long long)(rng() % (2 * span + 1)) - span;
        assert(nearest_smaller_left(a) == brute(a));
    }
    cout << "monotonic-stack-nearest-smaller: ok\n";
    return 0;
}
