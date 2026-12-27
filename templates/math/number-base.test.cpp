// Stress test: number-base.cpp against strtoll, a digit-by-digit brute force and __int128 around the overflow border.
#define main template_demo_main
#include "number-base.cpp"
#undef main

#include <cassert>
#include <cstdlib>
#include <random>

int main() {
    // the worked examples of the page
    assert(to_base(45, 2) == "101101" && from_base("101101", 2) == 45 && to_base(45, 16) == "2D");
    assert(from_base("2D", 16) == 45 && from_base("2d", 16) == 45 && convert_base("101101", 2, 16) == "2D");
    assert(to_base(0, 2) == "0" && from_base("0", 2) == 0 && from_base("000101", 2) == 5 && convert_base("0007", 8, 8) == "7");
    assert(digit_sum(45, 2) == 4 && digit_sum(45, 10) == 9 && digit_sum(0, 7) == 0);
    assert(from_base("", 2) == -1 && from_base("102", 2) == -1 && from_base("-5", 10) == -1 && convert_base("12", 2, 10).empty());
    // the border of long long
    assert(from_base("9223372036854775807", 10) == LLONG_MAX && from_base("9223372036854775808", 10) == -1);
    assert(from_base("7FFFFFFFFFFFFFFF", 16) == LLONG_MAX && from_base("8000000000000000", 16) == -1);
    assert(from_base(string(63, '1'), 2) == LLONG_MAX && from_base("1" + string(63, '0'), 2) == -1);
    mt19937_64 rng(7);
    // every small number in every base: round trip, strtoll, digit count, digit sum by counting upwards
    for (int b = 2; b <= 36; ++b) {
        string odo = "0";                          // an odometer: add 1 with carries
        for (int x = 0; x <= 3000; ++x) {
            string s = to_base(x, b);
            assert(s == odo && from_base(s, b) == x && strtoll(s.c_str(), nullptr, b) == x);
            int sum = 0;
            for (char c : odo) sum += digit_value(c);
            assert(digit_sum(x, b) == sum);
            int i = (int)odo.size() - 1;
            while (i >= 0 && digit_value(odo[i]) == b - 1) odo[i--] = '0';
            if (i < 0) odo = "1" + odo; else odo[i] = digit_char(digit_value(odo[i]) + 1);
        }
    }
    // random digit strings of any length, with __int128 as the judge of overflow
    for (int round = 0; round < 200000; ++round) {
        int b = 2 + int(rng() % 35), len = 1 + int(rng() % 70);
        string s;
        __int128 v = 0;
        bool big = false;
        for (int i = 0; i < len; ++i) {
            int d = int(rng() % b);
            s += digit_char(d);
            v = v * b + d;
            if (v > LLONG_MAX) { big = true; v = LLONG_MAX; }
        }
        long long got = from_base(s, b);
        assert(got == (big ? -1 : (long long)v));
        if (!big) assert(from_base(to_base(got, b), b) == got);
    }
    cout << "number-base: ok\n";
    return 0;
}
