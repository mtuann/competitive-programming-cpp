// Stress test: count_up_to / count_range of digit-dp-skeleton.cpp vs a loop over the numbers.
#define main template_demo_main
#include "digit-dp-skeleton.cpp"
#undef main

#include <cassert>
#include <random>

bool valid(long long x) {
    string s = to_string(x);
    for (size_t i = 1; i < s.size(); ++i)
        if (s[i] == s[i - 1]) return false;
    return true;
}

int main() {
    // Every bound 0..20000 against a running brute-force count (covers 1-5 digit bounds, powers of ten, 0).
    long long brute = 0;
    for (long long x = 0; x <= 20000; ++x) {
        brute += valid(x);
        assert(count_up_to(x) == brute);
    }
    // The worked example and the CSES sample.
    assert(count_up_to(325) == 276);
    assert(count_range(123, 321) == 171);
    // Edge values: below zero, a = 0, a = b.
    assert(count_up_to(-1) == 0 && count_range(0, 0) == 1 && count_range(11, 11) == 0 && count_range(12, 12) == 1);
    // 10^18: 1 (the zero) + sum over lengths L = 1..18 of 9^L; 10^18 itself has adjacent zeros.
    long long closed = 1, p = 1;
    for (int L = 1; L <= 18; ++L) p *= 9, closed += p;
    assert(count_up_to(1000000000000000000LL) == closed);
    assert(count_up_to(999999999999999999LL) == closed);
    // Short random windows near huge numbers, checked number by number.
    mt19937_64 rng(2220);
    for (int it = 0; it < 300; ++it) {
        long long a = (long long)(rng() % 1000000000000000000ULL), b = a + (long long)(rng() % 300);
        long long cnt = 0;
        for (long long x = a; x <= b; ++x) cnt += valid(x);
        assert(count_range(a, b) == cnt);
    }
    // Long long max: 19 digits, no overflow in the count (it is at most X + 1).
    long long big = 9223372036854775807LL;
    assert(count_up_to(big) >= count_up_to(big - 1000) && count_up_to(big) <= big);
    cout << "ok\n";
    return 0;
}
