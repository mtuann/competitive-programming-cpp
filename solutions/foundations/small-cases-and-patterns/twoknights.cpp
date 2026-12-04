// CSES 1072 Two Knights: for every k = 1..n, count the ways to place two knights on a k x k board so
// that they do not attack each other. Limits: 1 <= n <= 10000.
// Idea (small cases and patterns): a brute force prints the answers for k = 1..8; total pairs minus
// attacking pairs, and the attacking pairs 0 0 8 24 48 80 120 168 have constant second differences 8,
// so the guess is 4(k-1)(k-2). Proof: every attacking pair fills exactly one 2x3 or 3x2 box, and every
// box holds exactly 2 attacking pairs; there are (k-1)(k-2) boxes of each shape.
// Complexity: O(1) per k, O(n) in total; O(1) memory.
// Assumes: k is the board side, 1-based (k = 1..n); answers up to about 5e15 need long long.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/small-cases-and-patterns/
#include <iostream>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    long long n;
    cin >> n;
    for (long long k = 1; k <= n; ++k) {
        long long cells = k * k;
        long long total = cells * (cells - 1) / 2;    // unordered pairs of distinct cells
        long long attacking = 4 * (k - 1) * (k - 2);  // 2 per 2x3 box, 2 per 3x2 box
        cout << total - attacking << '\n';
    }
    return 0;
}
