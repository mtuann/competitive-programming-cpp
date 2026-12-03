// Brute force for CSES 1727 Candy Lottery: enumerate all k^n ways to hand out the candies (an odometer over
// n digits 1..k), add up the maximum of each, divide by k^n. Fine for k^n <= about 10^5.
#include <algorithm>
#include <iomanip>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> c(n, 1);
    long double total = 0, ways = 0;
    while (true) {
        total += *max_element(c.begin(), c.end());
        ways += 1;
        int i = 0;
        while (i < n && c[i] == k) c[i++] = 1;
        if (i == n) break;
        ++c[i];
    }
    cout << fixed << setprecision(6) << total / ways << '\n';
    return 0;
}
