// Brute force for CSES 1713 Counting Divisors: test every d from 1 to x.
// O(x) per query: far too slow for 1e5 queries of 1e6, but obviously correct on small tests.
#include <iostream>

using namespace std;

int main() {
    int n;
    cin >> n;
    while (n--) {
        int x;
        cin >> x;
        int count = 0;
        for (int d = 1; d <= x; ++d) count += (x % d == 0);
        cout << count << '\n';
    }
    return 0;
}
