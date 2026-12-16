// Brute force for CSES 3228 Permuted Binary Strings: one query per value j = 1..n-1 with a single 1 at place j;
// the 1 comes back at the place i with a_i = j, and the place left over holds n. n - 1 queries, far over the
// budget of 10: run it with `./interactor <test-file> --no-limit`.

#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n + 1, n);
    for (int j = 1; j < n; ++j) {
        string b(n, '0');
        b[j - 1] = '1';
        cout << "? " << b << endl;
        string c;
        cin >> c;
        a[c.find('1') + 1] = j;
    }
    cout << '!';
    for (int i = 1; i <= n; ++i) cout << ' ' << a[i];
    cout << endl;
    return 0;
}
