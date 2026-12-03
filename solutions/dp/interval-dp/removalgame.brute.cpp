// Brute force for Removal Game: plain minimax over the game tree (no memo), O(2^n). Only for n <= 14.
// Returns the first player's best total directly (no score-difference trick).
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

vector<long long> a;

// best total the player to move collects from a[l..r]; sum = a[l] + ... + a[r]
long long play(int l, int r, long long sum) {
    if (l > r) return 0;
    long long takeLeft = a[l] + (sum - a[l] - play(l + 1, r, sum - a[l]));
    long long takeRight = a[r] + (sum - a[r] - play(l, r - 1, sum - a[r]));
    return max(takeLeft, takeRight);
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    a.assign(n, 0);
    long long sum = 0;
    for (auto &x : a) { cin >> x; sum += x; }
    cout << play(0, n - 1, sum) << '\n';
    return 0;
}
