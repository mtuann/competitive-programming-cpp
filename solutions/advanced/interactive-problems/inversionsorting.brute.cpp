// Brute force for CSES 3140 Inversion Sorting: bubble sort through the judge. Swap each adjacent pair
// (reverse [j, j + 1]); if the inversion count went up, the pair was in order, so swap it back. O(n^2)
// operations, far over the budget of 4n: run it with `./interactor <test-file> --no-limit`.

#include <cstdlib>
#include <iostream>

using namespace std;

long long rev(int i, int j) {
    cout << i << ' ' << j << endl;
    long long inv;
    if (!(cin >> inv) || inv == 0) exit(0);
    return inv;
}

int main() {
    int n;
    cin >> n;
    long long cur = rev(1, 1);  // a no-op that reads the inversion count
    while (true)
        for (int j = 1; j < n; ++j) {
            long long now = rev(j, j + 1);
            if (now > cur) now = rev(j, j + 1);  // the pair was in order: undo
            cur = now;
        }
}
