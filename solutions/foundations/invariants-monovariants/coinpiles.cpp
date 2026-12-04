// CSES 1754 Coin Piles: two piles of a and b coins; a move removes one coin from the left pile and two from
// the right, or two from the left and one from the right. Can both piles be emptied? t <= 1e5, 0 <= a, b <= 1e9.
// Idea (invariant + bound + construction): every move removes 3 coins, so (a + b) mod 3 never changes and must
// be 0. Every move removes at most twice as much from one pile as from the other, so a <= 2b and b <= 2a.
// Together they are enough: x = (2b - a) / 3 moves of the first kind and y = (2a - b) / 3 of the second kind
// are non-negative integers and empty the piles.
// Complexity: O(1) per test. a, b, a + b and 2a all fit in int (2e9 < 2^31 - 1); long long spares the check.
// Assumes: nothing to index; output YES / NO in capitals, as in the statement.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/invariants-monovariants/
#include <iostream>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t;
    cin >> t;
    while (t--) {
        long long a, b;
        cin >> a >> b;
        bool invariant = (a + b) % 3 == 0;     // a + b drops by exactly 3 per move
        bool bound = 2 * a >= b && 2 * b >= a;  // no pile can outlast twice the other
        cout << (invariant && bound ? "YES" : "NO") << '\n';
    }
    return 0;
}
