// Template: digits and number bases (radix conversion) for bases 2..36
// Signal: "write n in base b", "the number is given in binary / hexadecimal", sums or counts of digits in base b.
// Assumes: 2 <= b <= 36; the number is >= 0; a digit string has no sign and may start with zeros.
// Exposes: digit_value(c), digit_char(d), to_base(x, b), from_base(s, b) (-1 = not a number in base b, or it does not
//          fit in long long), convert_base(s, from, to), digit_sum(x, b).
// Complexity: O(number of digits) per call.
// Main trap: digits come out from last to first (reverse them), and x = 0 must give "0", not an empty string.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/number-theory-basics/

#include <algorithm>
#include <climits>
#include <iostream>
#include <string>

using namespace std;

int digit_value(char c) {                         // '7' -> 7, 'B' or 'b' -> 11, anything else -> -1
    if ('0' <= c && c <= '9') return c - '0';
    if ('A' <= c && c <= 'Z') return c - 'A' + 10;
    if ('a' <= c && c <= 'z') return c - 'a' + 10;
    return -1;
}

char digit_char(int d) { return d < 10 ? char('0' + d) : char('A' + d - 10); }

string to_base(long long x, int b) {
    if (x == 0) return "0";
    string s;
    while (x > 0) {
        s += digit_char(int(x % b));              // the last digit first
        x /= b;
    }
    reverse(s.begin(), s.end());
    return s;
}

long long from_base(const string &s, int b) {
    if (s.empty()) return -1;
    long long v = 0;
    for (char c : s) {
        int d = digit_value(c);
        if (d < 0 || d >= b) return -1;           // not a digit of base b
        if (v > (LLONG_MAX - d) / b) return -1;   // v * b + d would overflow
        v = v * b + d;
    }
    return v;
}

string convert_base(const string &s, int from, int to) {
    long long v = from_base(s, from);
    return v < 0 ? "" : to_base(v, to);
}

int digit_sum(long long x, int b) {
    int sum = 0;
    for (; x > 0; x /= b) sum += int(x % b);
    return sum;
}

// Demo: reads a digit string and two bases, prints the number in the second base ("1101 2 10" -> 13).
int main() {
    string s;
    int from, to;
    if (cin >> s >> from >> to) cout << convert_base(s, from, to) << '\n';
    return 0;
}
