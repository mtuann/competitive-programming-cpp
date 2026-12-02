// Brute force for VNOJ CRYPTKEY (VOI 2015): build the whole closure of {a_1..a_n} under gcd and lcm
// by repeating "add gcd(x, y) and lcm(x, y) for every pair" until nothing new appears, then look k up.
// Only for small values: the closure lives among the divisors of lcm(a_1..a_n).
#include <iostream>
#include <numeric>
#include <set>
#include <vector>

using namespace std;

int main() {
    int T;
    cin >> T;
    while (T--) {
        int n;
        cin >> n;
        set<long long> s;
        for (int i = 0; i < n; ++i) {
            long long a;
            cin >> a;
            s.insert(a);
        }
        long long k;
        cin >> k;
        bool grew = true;
        while (grew) {
            grew = false;
            vector<long long> v(s.begin(), s.end());
            for (size_t i = 0; i < v.size(); ++i)
                for (size_t j = i + 1; j < v.size(); ++j) {
                    long long g = gcd(v[i], v[j]), l = v[i] / g * v[j];
                    grew |= s.insert(g).second;
                    grew |= s.insert(l).second;
                }
        }
        cout << (s.count(k) ? "YES" : "NO") << '\n';
    }
    return 0;
}
