// Brute force for CSES 1645 Nearest Smaller Values: for every position, walk left until a smaller value.
// O(n^2) in the worst case (all values equal), but obviously correct, so we trust it on small tests.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    for (int i = 0; i < n; ++i) {
        int answer = 0;
        for (int j = i - 1; j >= 0; --j) {
            if (a[j] < a[i]) {
                answer = j + 1;
                break;
            }
        }
        cout << answer << (i + 1 == n ? '\n' : ' ');
    }
    return 0;
}
