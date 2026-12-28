// Brute force for CSES 1727 Candy Lottery: enumerate all k^n ways to hand out the candies (an odometer over
// n digits 1..k), add up the maximum of each, divide by k^n and round half to even, all in integers. Fine for
// k^n <= 10^7.
#include <algorithm>
#include <cstdio>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> c(n, 1);
    long long total = 0, ways = 0;
    while (true) {
        total += *max_element(c.begin(), c.end());
        ++ways;
        int i = 0;
        while (i < n && c[i] == k) c[i++] = 1;
        if (i == n) break;
        ++c[i];
    }
    long long x = total * 1000000, q = x / ways, rem = x % ways;  // total <= 10^8, so x <= 10^14
    if (2 * rem > ways || (2 * rem == ways && q % 2 == 1)) ++q;
    printf("%lld.%06lld\n", q / 1000000, q % 1000000);
    return 0;
}
