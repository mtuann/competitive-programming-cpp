// Brute force for CSES 1623 Apple Division: recursion "apple i goes left or right".
// Same 2^n splits as the mask loop but enumerated differently, so a bug in the mask code shows up.
#include <iostream>
#include <vector>

using namespace std;

int n;
vector<long long> p;

long long go(int i, long long left, long long right) {
    if (i == n) return left > right ? left - right : right - left;
    long long a = go(i + 1, left + p[i], right);
    long long b = go(i + 1, left, right + p[i]);
    return a < b ? a : b;
}

int main() {
    cin >> n;
    p.resize(n);
    for (auto &x : p) cin >> x;
    cout << go(0, 0, 0) << '\n';
    return 0;
}
