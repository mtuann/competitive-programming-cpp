// Template: digit DP, count the integers x in [0, X] whose decimal digits obey a rule (here: no two equal adjacent digits).
// Signal: "how many integers in [a, b]" with b up to 10^18 (or a decimal string), and a rule on the digits.
// State: solve(pos, tight, started, prev) = number of ways to fill digits pos..len-1 so that the whole number obeys the rule.
// Exposes: count_up_to(X) = #valid in [0, X] (0 if X < 0); count_range(a, b) = count_up_to(b) - count_up_to(a - 1);
//   allowed(started, prev, dig) = the property hook: the only line to change for another adjacency rule.
// Assumes: 0 <= X <= 9.2 * 10^18 (long long); digits = to_string(X), position 0 = the MOST significant (leftmost) digit,
//   pos runs 0..len; prev = 10 means "no real digit yet"; the integer 0 is the path of all zeros and counts once.
// Memo: only states with tight = 0 are stored (a tight state is visited once per position); cleared per bound.
// Complexity: O(len * 2 * 11 * 10) time per bound (len <= 19); memo 20 * 2 * 11 long long = 3520 bytes; recursion depth len + 1.
// Main trap: treating leading zeros as real digits (forgetting started), or answering [a, b] as count_up_to(b) - count_up_to(a).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/digit-dp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/digit-dp/countingnumbers/

#include <cstring>
#include <iostream>
#include <string>

using namespace std;

string digits;            // the bound, most significant digit first
long long memo[20][2][11];  // memo[pos][started][prev], tight = 0 only
bool seen[20][2][11];

// Property hook: may digit dig follow the digits chosen so far? (started = a nonzero digit was placed)
bool allowed(int started, int prev, int dig) {
    return !(started && dig == prev);  // rule: no two equal adjacent digits
}

long long solve(int pos, int tight, int started, int prev) {
    if (pos == (int)digits.size()) return 1;  // every digit placed: one valid number
    if (!tight && seen[pos][started][prev]) return memo[pos][started][prev];
    int limit = tight ? digits[pos] - '0' : 9;
    long long ans = 0;
    for (int dig = 0; dig <= limit; ++dig) {
        if (!allowed(started, prev, dig)) continue;
        int ntight = tight && dig == limit;
        int nstarted = started || dig != 0;
        int nprev = nstarted ? dig : 10;
        ans += solve(pos + 1, ntight, nstarted, nprev);
    }
    if (!tight) {
        seen[pos][started][prev] = true;
        memo[pos][started][prev] = ans;
    }
    return ans;
}

long long count_up_to(long long x) {
    if (x < 0) return 0;
    digits = to_string(x);
    memset(seen, 0, sizeof(seen));  // pos means "len - pos digits left", which depends on the bound
    return solve(0, 1, 0, 10);
}

long long count_range(long long a, long long b) { return count_up_to(b) - count_up_to(a - 1); }

int main() {
    cout << count_up_to(325) << ' ' << count_range(123, 321) << '\n';  // 276 171
    return 0;
}
