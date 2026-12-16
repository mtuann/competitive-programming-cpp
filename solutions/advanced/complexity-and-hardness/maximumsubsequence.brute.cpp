// Brute force for CF 888E Maximum Subsequence: the set of residues of all subset sums, built one element at a
// time (every subset is represented; the set never exceeds min(2^n, m) members), then its maximum.
#include <iostream>
#include <set>
using namespace std;

int main() {
    int n;
    long long m;
    cin >> n >> m;
    set<long long> res = {0};
    for (int i = 0; i < n; ++i) {
        long long a;
        cin >> a;
        set<long long> next = res;
        for (long long r : res) next.insert((r + a) % m);
        res = next;
    }
    cout << *res.rbegin() << '\n';
    return 0;
}
