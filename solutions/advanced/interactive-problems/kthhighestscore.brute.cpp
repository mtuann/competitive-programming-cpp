// Brute force for CSES 3305 K-th Highest Score: ask all 2n scores, sort them in decreasing order and
// print the k-th. 2n queries, so it is run only on small n against the interactor with --no-limit.
#include <algorithm>
#include <functional>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> all;
    for (char c : {'F', 'S'})
        for (int i = 1; i <= n; ++i) {
            cout << c << ' ' << i << endl;
            long long s;
            cin >> s;
            all.push_back(s);
        }
    sort(all.begin(), all.end(), greater<long long>());
    cout << "! " << all[k - 1] << endl;
    return 0;
}
