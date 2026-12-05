// Brute force for Circular Barn: the statement acted out literally. For every door, the cows enter one by one;
// each walks clockwise, one interior door at a time, until she finds a room that still needs a cow.
// No formula, no "d * r" product: just the walk. O(n * C * n) with C = r[0] + ... + r[n-1] cows; small inputs only.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> r(n);
    int cows = 0;
    for (int &x : r) cin >> x, cows += x;
    long long best = -1;
    for (int s = 0; s < n; ++s) {
        vector<int> need = r;
        long long walked = 0;
        for (int c = 0; c < cows; ++c) {
            int room = s;
            while (need[room] == 0) {
                room = room + 1 == n ? 0 : room + 1;  // pass one interior door
                ++walked;
            }
            --need[room];
        }
        if (best < 0 || walked < best) best = walked;
    }
    cout << best << '\n';
    return 0;
}
