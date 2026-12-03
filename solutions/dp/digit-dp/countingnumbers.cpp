// Problem: Counting Numbers
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2220
// Topic: digit DP, previous-digit state, range counting
// Idea: count_up_to(x) counts the numbers in [0, x] with no two equal adjacent digits, filling the
// digits of x from the most significant one (position 0) with the state (pos, tight, started, prev);
// the answer is count_up_to(b) - count_up_to(a - 1).

#include <cstring>
#include <iostream>
#include <string>

using namespace std;

string digits;              // the bound, most significant digit first
long long memo[20][2][11];  // memo[pos][started][prev], tight = 0 only
bool seen[20][2][11];

long long solve(int pos, int tight, int started, int prev) {
    if (pos == (int)digits.size()) return 1;
    if (!tight && seen[pos][started][prev]) return memo[pos][started][prev];
    int limit = tight ? digits[pos] - '0' : 9;
    long long ans = 0;
    for (int dig = 0; dig <= limit; ++dig) {
        if (started && dig == prev) continue;  // two equal adjacent digits
        int ntight = tight && dig == limit;
        int nstarted = started || dig != 0;
        int nprev = nstarted ? dig : 10;  // 10 = no real digit yet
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
    memset(seen, 0, sizeof(seen));
    return solve(0, 1, 0, 10);
}

int main() {
    long long a, b;
    cin >> a >> b;
    cout << count_up_to(b) - count_up_to(a - 1) << '\n';
    return 0;
}
